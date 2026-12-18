const {
  QueryTypes,
  Transaction,
} = require("sequelize");

const db = require("../config/database");

const User = require("../models/User");

// Number of members per page.

const PAGE_SIZE = 10;

// ==========================================
// PREMIUM LEADERBOARD
// ==========================================

async function getLeaderboard(req, res) {

  // ======================================
  // CHECK AUTHENTICATION
  // ======================================

  if (!req.user) {
    return res.status(401).json({
      message: "Please log in.",
    });
  }

  // ======================================
  // PREMIUM ACCESS CONTROL
  // ======================================

  const denied = () =>
    res.status(403).json({
      message: "Premium membership required.",
    });

  if (
    req.user.isPremium !== true &&
    req.user.isPremium !== 1
  ) {
    return denied();
  }

  // ======================================
  // READ PAGINATION AND SEARCH PARAMETERS
  // ======================================

  const {
    after = "",
    q = "",
  } = req.query;

  // Validate search and cursor values.

  if (
    typeof q !== "string" ||
    q.length > 100 ||
    typeof after !== "string" ||
    (
      after &&
      !/^\d{1,20}(?:\.\d{1,2})?_[1-9]\d{0,9}$/.test(after)
    )
  ) {
    return res.status(400).json({
      message: "Invalid search or cursor.",
    });
  }

  const [amount, id] = after.split("_");

  const search = q.trim();

  // ======================================
  // CONSISTENT DATABASE READ
  // ======================================

  const result = await db.transaction(

    {
      isolationLevel:
        Transaction.ISOLATION_LEVELS.REPEATABLE_READ,
    },

    async (transaction) => {

      // ==================================
      // VERIFY CURRENT PREMIUM MEMBERSHIP
      // ==================================

      const viewer = await User.findOne({

        where: {
          id: req.user.id,
          isPremium: true,
        },

        attributes: [
          "id",
          "totalExpense",
        ],

        raw: true,

        transaction,
      });

      if (!viewer) {
        return null;
      }

      // ==================================
      // FETCH PREMIUM MEMBERS ONLY
      // ==================================

      const rows = await db.query(

        `
        SELECT
          id,
          name,
          totalExpense

        FROM users

        WHERE isPremium = 1

        ${
          search
            ? "AND LOCATE(:search, name) > 0"
            : ""
        }

        ${
          after
            ? `AND (
                totalExpense <
                  CAST(:amount AS DECIMAL(22,2))

                OR (

                  totalExpense =
                    CAST(:amount AS DECIMAL(22,2))

                  AND id > :id

                )
              )`
            : ""
        }

        ORDER BY
          totalExpense DESC,
          id ASC

        LIMIT ${PAGE_SIZE + 1}
        `,

        {
          replacements: {
            search,
            amount,
            id: Number(id || 0),
          },

          type: QueryTypes.SELECT,

          transaction,
        }
      );

      // ==================================
      // CHECK FOR NEXT PAGE
      // ==================================

      const hasMore = rows.length > PAGE_SIZE;

      if (hasMore) {
        rows.pop();
      }

      const last = rows.at(-1);

      // ==================================
      // CALCULATE GLOBAL RANKINGS
      // ==================================

      // Include the logged-in user's total,
      // even when they are on another page.

      const scores = [
        ...new Set(
          [viewer, ...rows].map(
            row => row.totalExpense
          )
        ),
      ];

      const params = {
        mine: viewer.totalExpense,

        bottom:
          last?.totalExpense ??
          viewer.totalExpense,
      };

      // Calculate ranks together in one
      // database query.

      const counts = scores.map(
        (score, index) => {

          params["v" + index] = score;

          return `
            1 + COUNT(
              CASE
                WHEN totalExpense >
                  CAST(:v${index} AS DECIMAL(22,2))
                THEN 1
              END
            ) AS r${index}
          `;
        }
      );

      const [ranks] = await db.query(

        `
        SELECT
          ${counts.join(", ")}

        FROM users

        WHERE isPremium = 1

        AND totalExpense > LEAST(
          CAST(:mine AS DECIMAL(22,2)),
          CAST(:bottom AS DECIMAL(22,2))
        )
        `,

        {
          replacements: params,

          type: QueryTypes.SELECT,

          transaction,
        }
      );

      // Find the rank belonging to each amount.

      const rankOf = (score) => {
        return Number(
          ranks["r" + scores.indexOf(score)]
        );
      };

      // ==================================
      // PREPARE RESPONSE
      // ==================================

      return {

        // Current premium user's ranking.

        me: {
          rank: rankOf(
            viewer.totalExpense
          ),

          totalExpense:
            viewer.totalExpense,
        },

        // Current page of premium members.

        leaderboard: rows.map(row => ({

          rank: rankOf(
            row.totalExpense
          ),

          name: row.name,

          totalExpense:
            row.totalExpense,

          isYou:
            row.id === viewer.id,
        })),

        // Cursor for the next page.

        nextCursor: hasMore
          ? last.totalExpense + "_" + last.id
          : null,
      };
    }
  );

  if (!result) {
    return denied();
  }

  return res.status(200).json(result);
}

module.exports = {
  getLeaderboard,
};