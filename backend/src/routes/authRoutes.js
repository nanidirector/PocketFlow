const express = require("express");

const { rateLimit } = require("express-rate-limit");

const {
  signup,
  login,
} = require("../controllers/authController");

const {
  requireUser,
} = require("../middleware/authMiddleware");

const router = express.Router();

// =========================================
// RATE LIMITING
// =========================================

function createLimit() {
  return rateLimit({
    windowMs: 60 * 1000,
    limit: 15,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    message: {
      message:
        "Too many attempts. Please try again in a minute.",
    },
  });
}

// =========================================
// SIGNUP ROUTE
// =========================================

router.post(
  "/signup",
  createLimit(),
  signup
);

// =========================================
// LOGIN ROUTE
// =========================================

router.post(
  "/login",
  createLimit(),
  login
);

// =========================================
// GET AUTHENTICATED USER
// =========================================

router.get("/me", requireUser, (req, res) => {
  return res.status(200).json({
    message: "User authenticated successfully",

    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
    },
  });
});

// =========================================
// LOGOUT ROUTE
// =========================================

router.post("/logout", (req, res) => {
  // Clear any remaining legacy session cookie
  res.clearCookie("pf_session", {
    path: "/api",
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
  });

  return res.status(204).end();
});

// =========================================
// EXPORT ROUTER
// =========================================

module.exports = router;