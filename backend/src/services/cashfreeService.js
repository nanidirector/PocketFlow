const {
  Cashfree,
  CFEnvironment,
} = require("cashfree-pg");

// =========================================
// CASHFREE CONFIGURATION
// =========================================

const appId =
  process.env.CASHFREE_APP_ID?.trim();

const secret =
  process.env.CASHFREE_SECRET_KEY?.trim();

if (!appId || !secret) {
  throw new Error(
    "Missing Cashfree test keys in backend/.env"
  );
}

// Initialize Cashfree in sandbox mode

const cashfree = new Cashfree(
  CFEnvironment.SANDBOX,
  appId,
  secret
);

// =========================================
// PREMIUM MEMBERSHIP CONFIGURATION
// =========================================

const PREMIUM_AMOUNT = 99;

const CURRENCY = "INR";

// =========================================
// CREATE CASHFREE ORDER
// =========================================

async function createCheckout(order) {

  const { data } = await cashfree.PGCreateOrder({

    order_id: order.orderId,

    order_amount: Number(order.amount),

    order_currency: order.currency,

    customer_details: {

      customer_id: "pf_" + order.userId,

      // Sample phone number for sandbox only
      customer_phone: "9999999999",

    },

    order_note: "PocketFlow Premium",

  });

  // Validate Cashfree response

  if (
    data?.order_id !== order.orderId ||
    !data?.payment_session_id
  ) {

    throw new Error(
      "Cashfree did not return a valid checkout session."
    );

  }

  return data.payment_session_id;
}

// =========================================
// VERIFY CASHFREE PAYMENT
// =========================================

async function verifyPayment(order) {

  const orderId = order.orderId;

  // Fetch order and payment details

  const [
    orderResponse,
    paymentsResponse,
  ] = await Promise.all([

    cashfree.PGFetchOrder(orderId),

    cashfree.PGOrderFetchPayments(orderId),

  ]);

  const remote = orderResponse.data;

  const payments = paymentsResponse.data;

  // =========================================
  // VALIDATE ORDER DETAILS
  // =========================================

  if (
    remote?.order_id !== orderId ||

    remote.customer_details?.customer_id !==
      "pf_" + order.userId ||

    Number(remote.order_amount) !==
      Number(order.amount) ||

    remote.order_currency !== order.currency ||

    !Array.isArray(payments)
  ) {

    throw new Error(
      "Cashfree response does not match this order."
    );

  }

  // =========================================
  // CHECK SUCCESSFUL PAYMENT
  // =========================================

  const paid = payments.find(
    (payment) =>

      payment.order_id === orderId &&

      payment.payment_status === "SUCCESS" &&

      Number(payment.payment_amount) ===
        Number(order.amount) &&

      payment.payment_currency ===
        order.currency

  );

  if (
    remote.order_status === "PAID" &&
    paid
  ) {

    return "SUCCESSFUL";

  }

  // =========================================
  // CHECK FAILED PAYMENT
  // =========================================

  const allFailed =

    payments.length > 0 &&

    payments.every(
      (payment) =>

        payment.order_id === orderId &&

        payment.payment_status === "FAILED"

    );

  if (
    remote.order_status !== "PAID" &&
    allFailed
  ) {

    return "FAILED";

  }

  // =========================================
  // PAYMENT STILL PROCESSING
  // =========================================

  return "PENDING";
}

// =========================================
// EXPORTS
// =========================================

module.exports = {

  PREMIUM_AMOUNT,

  CURRENCY,

  createCheckout,

  verifyPayment,

};