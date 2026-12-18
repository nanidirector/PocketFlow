const User = require("../models/User");

// OPTIMIZED PREMIUM LEADERBOARD

async function getLeaderboard(req, res) {

  // CHECK PREMIUM MEMBERSHIP

  if (
    req.user.isPremium !== true &&
    req.user.isPremium !== 1
  ) {
    return res.status(403).json({
      message: "Premium membership required.",
    });
  }

  // FETCH PRECOMPUTED TOTALS


  const rows = await User.findAll({

    attributes: [
      "id",
      "name",
      "totalExpense",
    ],

    order: [
      ["totalExpense", "DESC"],
      ["id", "ASC"],
    ],

    raw: true,
  });

  // ASSIGN RANKINGS

  let rank = 0;

  const leaderboard = rows.map(
    (row, index) => {

      // Equal expense totals share a rank.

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
    }
  );

  return res.status(200).json({
    leaderboard,
  });
}

module.exports = {
  getLeaderboard,
};