const express = require("express");

// =========================================
// AUTHENTICATION MIDDLEWARE
// =========================================

const {
  requireUser,
} = require("../middleware/authMiddleware");

// =========================================
// PAYMENT CONTROLLERS
// =========================================

const {
  createOrder,
  verifyPayment,
  paymentWebhook,
} = require("../controllers/paymentController");

// =========================================
// INITIALIZE EXPRESS ROUTER
// =========================================

const router = express.Router();

// =========================================
// CASHFREE WEBHOOK ROUTE
// =========================================

// POST /api/payments/webhook

// Preserve original request body for
// Cashfree signature verification

router.post(

  "/webhook",

  express.raw({
    type: "application/json",
    limit: "256kb",
  }),

  paymentWebhook

);

// =========================================
// JSON REQUEST PARSER
// =========================================

const readJson = express.json({
  limit: "10kb",
});

// =========================================
// CREATE PREMIUM MEMBERSHIP ORDER
// =========================================

// POST /api/payments/orders

router.post(

  "/orders",

  requireUser,

  readJson,

  createOrder

);

// =========================================
// VERIFY PAYMENT STATUS
// =========================================

// POST /api/payments/orders/:orderId/verify

router.post(

  "/orders/:orderId/verify",

  requireUser,

  readJson,

  verifyPayment

);

// =========================================
// EXPORT ROUTER
// =========================================

module.exports = router;