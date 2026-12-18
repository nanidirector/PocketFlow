const { fn, col } = require("sequelize");

const User = require("../models/User");

const Expense = require("../models/Expense");

// ==========================================
// GET OPTIMIZED LEADERBOARD
// ==========================================

async function getLeaderboard(req, res) {

  // Check premium membership.

  if (
    req.user.isPremium !== true &&
    req.user.isPremium !== 1
  ) {
    return res.status(403).json({
      message: "Premium membership required.",
    });
  }

  // ==========================================
  // SINGLE AGGREGATE DATABASE QUERY
  // ==========================================

  const rows = await User.findAll({

    // Fetch only the required columns.

    attributes: [
      "id",
      "name",

      [
        fn(
          "COALESCE",
          fn("SUM", col("Expenses.amount")),
          0
        ),

        "totalExpense",
      ],
    ],

    // Join the expenses table.

    include: [
      {
        model: Expense,

        attributes: [],

        required: false,
      },
    ],

    // Group expenses belonging to each user.

    group: [
      "User.id",
      "User.name",
    ],

    // Highest spending first.

    order: [
      [col("totalExpense"), "DESC"],
      ["id", "ASC"],
    ],

    // Return plain JavaScript objects.

    raw: true,

    // Measure database query execution time.

    benchmark: true,

    logging:
      process.env.LOG_LEADERBOARD_SQL === "1"
        ? (sql, ms) => {
            console.log(
              `[Leaderboard ${ms} ms] ${sql}`
            );
          }
        : false,
  });

  // ==========================================
  // ASSIGN USER RANKINGS
  // ==========================================

  let rank = 0;

  const leaderboard = rows.map((row, index) => {

    // Users with equal expenses share a rank.

    if (
      index === 0 ||
      row.totalExpense !==
        rows[index - 1].totalExpense
    ) {
      rank = index + 1;
    }

    return {
      rank,

      name: row.name,

      totalExpense: row.totalExpense,

      isYou: row.id === req.user.id,
    };
  });

  // ==========================================
  // SEND RESPONSE TO FRONTEND
  // ==========================================

  return res.json({
    leaderboard,
  });
}

module.exports = {
  getLeaderboard,
};