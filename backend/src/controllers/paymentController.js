const {
  createHmac,
  timingSafeEqual,
} = require("node:crypto");

const db = require("../config/database");

const User = require("../models/User");

const Order = require("../models/Order");

const {
  PREMIUM_AMOUNT,
  CURRENCY,
  createCheckout,
  verifyPayment: checkCashfree,
} = require("../services/cashfreeService");

// =========================================
// PAYMENT RESPONSE MESSAGES
// =========================================

const messages = {

  PENDING: "Payment is still pending.",

  SUCCESSFUL: "Transaction successful",

  FAILED: "TRANSACTION FAILED",

};

// =========================================
// CREATE PREMIUM MEMBERSHIP ORDER
// POST /api/payments/orders
// =========================================

async function createOrder(req, res) {

  // Check authentication

  if (!req.user?.id) {
    return res.sendStatus(401);
  }

  // Fetch current user from database

  const user = await User.findByPk(
    req.user.id,
    {
      attributes: [
        "id",
        "isPremium",
      ],
    }
  );

  // User does not exist

  if (!user) {
    return res.sendStatus(401);
  }

  // Prevent existing premium users
  // from purchasing again

  if (user.isPremium) {

    return res.status(409).json({
      message: "You already have Premium membership.",
    });

  }

  // Create order in MySQL
  // Amount is determined by the backend

  const order = await Order.create({

    userId: user.id,

    amount: PREMIUM_AMOUNT,

    currency: CURRENCY,

    status: "PENDING",

  });

  let paymentSessionId;

  try {

    // Create checkout session with Cashfree

    paymentSessionId =
      await createCheckout(order);

  } catch (err) {

    // Handle rejected checkout requests

    const rejected = [400, 422].includes(
      err.response?.status
    );

    if (rejected) {

      await Order.update(

        {
          status: "FAILED",
        },

        {
          where: {
            id: order.id,
            status: "PENDING",
          },
        }

      );

    }

    // Network timeouts leave the payment
    // outcome uncertain.

    return res.status(502).json({

      orderId: order.orderId,

      message: rejected

        ? "Cashfree rejected the checkout request."

        : "Could not confirm checkout creation. Check the order before retrying.",

    });

  }

  // Send checkout details to frontend

  return res.status(201).json({

    orderId: order.orderId,

    paymentSessionId,

    amount: order.amount,

    currency: order.currency,

    status: order.status,

  });

}

// =========================================
// SYNCHRONIZE PAYMENT WITH DATABASE
// =========================================

async function syncPayment(order) {

  // Prevent duplicate successful processing

  if (order.status === "SUCCESSFUL") {
    return "SUCCESSFUL";
  }

  // Verify payment directly with Cashfree

  const result = await checkCashfree(order);

  // Start MySQL transaction

  return db.transaction(async (transaction) => {

    // Lock order while updating payment

    const current = await Order.findByPk(
      order.id,
      {
        transaction,

        lock: transaction.LOCK.UPDATE,
      }
    );

    // Validate order consistency

    if (
      !current ||

      current.orderId !== order.orderId ||

      current.userId !== order.userId ||

      current.currency !== order.currency ||

      Number(current.amount) !== Number(order.amount)
    ) {

      throw new Error(
        "Order changed during verification."
      );

    }

    // Another request may have already
    // processed this payment

    if (current.status === "SUCCESSFUL") {
      return "SUCCESSFUL";
    }

    // =====================================
    // PAYMENT SUCCESSFUL
    // =====================================

    if (result === "SUCCESSFUL") {

      // Update order status

      await current.update(

        {
          status: "SUCCESSFUL",

          paidAt: new Date(),
        },

        {
          transaction,
        }

      );

      // Activate premium membership

      await User.update(

        {
          isPremium: true,
        },

        {
          where: {
            id: current.userId,
          },

          transaction,
        }

      );

      return "SUCCESSFUL";

    }

    // =====================================
    // PAYMENT FAILED
    // =====================================

    if (
      result === "FAILED" &&
      current.status === "PENDING"
    ) {

      await current.update(

        {
          status: "FAILED",
        },

        {
          transaction,
        }

      );

    }

    // Return current database status

    return current.status;

  });

}

// =========================================
// VERIFY PAYMENT
// POST /api/payments/orders/:orderId/verify
// =========================================

async function verifyPayment(req, res) {

  // Check authentication

  if (!req.user?.id) {
    return res.sendStatus(401);
  }

  // Extract order ID from URL

  const { orderId } = req.params;

  // Validate order ID format

  if (!/^pf_[a-f0-9-]{36}$/.test(orderId)) {

    return res.status(400).json({
      message: "Invalid order ID.",
    });

  }

  // Find order belonging to logged-in user

  const order = await Order.findOne({

    where: {

      orderId,

      userId: req.user.id,

    },

  });

  // Order does not exist or belongs
  // to another account

  if (!order) {

    return res.status(404).json({
      message: "Order not found.",
    });

  }

  try {

    const status = await syncPayment(order);

    return res.status(200).json({

      orderId: order.orderId,

      status,

      message: messages[status],

    });

  } catch {

    // Verification could not be completed

    return res.status(503).json({

      message:
        "Verification unavailable. Check this order again before paying.",

    });

  }

}

// =========================================
// VERIFY CASHFREE WEBHOOK SIGNATURE
// =========================================

function validSignature(req) {

  const timestamp = req.get(
    "x-webhook-timestamp"
  );

  const signature = req.get(
    "x-webhook-signature"
  );

  // Validate webhook headers and raw body

  if (
    !Buffer.isBuffer(req.body) ||

    !signature ||

    !/^\d{10}(\d{3})?$/.test(timestamp)
  ) {

    return false;

  }

  // Convert timestamp to milliseconds

  const time =
    Number(timestamp) *
    (timestamp.length === 10 ? 1000 : 1);

  // Reject webhook requests older
  // than five minutes

  if (
    Math.abs(Date.now() - time) >
    5 * 60 * 1000
  ) {

    return false;

  }

  // Generate expected signature

  const expected = createHmac(

    "sha256",

    process.env.CASHFREE_SECRET_KEY.trim()

  )
    .update(timestamp)
    .update(req.body)
    .digest();

  // Decode received signature

  const received = Buffer.from(
    signature,
    "base64"
  );

  // Compare signatures safely

  return (

    received.length === expected.length &&

    timingSafeEqual(received, expected)

  );

}

// =========================================
// CASHFREE PAYMENT WEBHOOK
// POST /api/payments/webhook
// =========================================

async function paymentWebhook(req, res) {

  // Verify authenticity of webhook

  if (!validSignature(req)) {

    return res.sendStatus(401);

  }

  let event;

  try {

    event = JSON.parse(
      req.body.toString("utf8")
    );

  } catch {

    return res.sendStatus(400);

  }

  // Extract Cashfree order ID

  const orderId =
    event?.data?.order?.order_id;

  if (typeof orderId !== "string") {

    return res.sendStatus(400);

  }

  // Fetch corresponding database order

  const order = await Order.findOne({

    where: {
      orderId,
    },

  });

  // Ignore unrelated orders

  if (!order) {

    return res.sendStatus(200);

  }

  try {

    // Verify payment through Cashfree API

    const status = await syncPayment(order);

    const reported =
      event.data.payment?.payment_status;

    // Request retry if Cashfree API
    // has not updated its status yet

    if (
      reported === "SUCCESS" &&
      status !== "SUCCESSFUL"
    ) {

      return res.sendStatus(503);

    }

    if (
      reported === "FAILED" &&
      status === "PENDING"
    ) {

      return res.sendStatus(503);

    }

    return res.sendStatus(200);

  } catch {

    return res.sendStatus(503);

  }

}

// =========================================
// EXPORT CONTROLLERS
// =========================================

module.exports = {

  createOrder,

  verifyPayment,

  paymentWebhook,

};