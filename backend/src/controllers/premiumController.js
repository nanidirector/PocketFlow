const { QueryTypes } = require("sequelize");
const db = require("../config/database");

async function getLeaderboard(req, res) {
  // Check the current membership from MySQL.
  if (
    req.user.isPremium !== true &&
    req.user.isPremium !== 1
  ) {
    return res.status(403).json({
      message: "Premium membership required.",
    });
  }

  // Calculate every user's total expenses.
  const rows = await db.query(
    `
    SELECT
      u.id,
      u.name,
      COALESCE(SUM(e.amount), 0) AS totalExpense

    FROM users AS u

    LEFT JOIN expenses AS e
      ON e.userId = u.id

    GROUP BY
      u.id,
      u.name

    ORDER BY
      totalExpense DESC,
      u.id ASC
    `,
    {
      type: QueryTypes.SELECT,
    }
  );

  // Assign rankings.
  let rank = 0;

  const leaderboard = rows.map((row, index) => {
    if (
      index === 0 ||
      row.totalExpense !== rows[index - 1].totalExpense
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

  return res.status(200).json({
    leaderboard,
  });
}

module.exports = {
  getLeaderboard,
};