const express = require("express");

const {
  requireUser,
} = require("../middleware/authMiddleware");

const {
  getLeaderboard,
} = require("../controllers/premiumController");

const router = express.Router();

// GET /api/premium/leaderboard

router.get(
  "/leaderboard",
  requireUser,
  getLeaderboard
);

module.exports = router;