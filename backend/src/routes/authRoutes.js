const express = require("express");

const { rateLimit } = require("express-rate-limit");

const {
  signup,
  login,
} = require("../controllers/authController");

const {
  requireUser,
  logout,
} = require("../middleware/session");

const router = express.Router();

// Rate limiting configuration
function createLimit() {
  return rateLimit({
    windowMs: 60 * 1000,
    limit: 15,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    message: {
      message: "Too many attempts. Try again in a minute.",
    },
  });
}

// Signup route
router.post("/signup", createLimit(), signup);

// Login route
router.post("/login", createLimit(), login);

// Get currently authenticated user
router.get("/me", requireUser, (req, res) => {
  return res.status(200).json({
    user: req.user,
  });
});

// Logout route
router.post("/logout", logout);

module.exports = router;