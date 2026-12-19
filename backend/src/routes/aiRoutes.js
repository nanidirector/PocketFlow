const router = require("express").Router();

const {
  rateLimit,
} = require("express-rate-limit");

const {
  requireUser,
} = require("../middleware/authMiddleware");

const {
  analyze,
} = require("../controllers/aiController");

// Allow 15 AI requests per user per minute

const limit = rateLimit({
  windowMs: 60 * 1000,

  limit: 15,

  keyGenerator: (req) => {
    return String(req.user.id);
  },

  message: {
    message:
      "Too many AI requests. Try again in a minute.",
  },
});

// Protected AI endpoint

router.post(
  "/analyze",
  requireUser,
  limit,
  analyze
);

module.exports = router;