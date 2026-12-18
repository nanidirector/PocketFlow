const express = require("express");

const {
  rateLimit,
} = require("express-rate-limit");

const {
  signup,
  login,
  me,
  logout,
} = require("../controllers/authController");

const {
  requireUser,
} = require("../middleware/authMiddleware");

// =========================================
// INITIALIZE ROUTER
// =========================================

const router = express.Router();

// =========================================
// RATE LIMITING
// =========================================

function createLimit() {
  return rateLimit({

    windowMs: 60_000,

    limit: 15,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    message: {
      message:
        "Too many attempts. Try again in a minute.",
    },

  });
}

// =========================================
// SIGNUP ROUTE
// POST /api/auth/signup
// =========================================

router.post(
  "/signup",
  createLimit(),
  signup
);

// =========================================
// LOGIN ROUTE
// POST /api/auth/login
// =========================================

router.post(
  "/login",
  createLimit(),
  login
);

// =========================================
// GET CURRENT USER
// GET /api/auth/me
// =========================================

router.get(
  "/me",
  requireUser,
  me
);

// =========================================
// LOGOUT ROUTE
// POST /api/auth/logout
// =========================================

router.post(
  "/logout",
  logout
);

// =========================================
// EXPORT ROUTER
// =========================================

module.exports = router;