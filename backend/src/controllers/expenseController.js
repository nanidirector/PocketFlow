const db = require("../config/database");
const User = require("../models/User");
const Expense = require("../models/Expense");

const {
  readExpense,
  categories,
} = require("../services/expenseInput");

const {
  Op,
  fn,
  col,
  literal,
} = require("sequelize");

const fields = [
  "id",
  "amount",
  "description",
  "category",
  "createdAt",
];


function publicExpense(row) {
  return Object.fromEntries(
    fields.map((key) => [key, row[key]])
  );
}

// VALIDATE EXPENSE ID

function validId(id) {
  return (
    /^[1-9]\d{0,9}$/.test(id) &&
    Number(id) <= 2147483647
  );
}

// 
// CONVERT RUPEES INTO PAISE

function paise(amount) {
  const match =
    /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(amount));

  if (!match) {
    throw new Error("Invalid stored amount");
  }

  return (
    BigInt(match[1]) * 100n +
    BigInt((match[2] || "").padEnd(2, "0"))
  );
}

// UPDATE USER TOTAL EXPENSE

async function changeTotal(
  user,
  added,
  removed,
  t
) {
  const next =
    paise(user.totalExpense) +
    paise(added) -
    paise(removed);

  if (next < 0n) {
    throw new Error(
      "Expense total needs reconciliation"
    );
  }

  const totalExpense =
    String(next / 100n) +
    "." +
    String(next % 100n).padStart(2, "0");

  await user.update(
    { totalExpense },
    { transaction: t }
  );
}

// MANAGED TRANSACTION

async function withAccount(userId, work) {
  return db.transaction(async (t) => {
    const user = await User.findByPk(userId, {
      attributes: ["id", "totalExpense"],

      transaction: t,

      lock: t.LOCK.UPDATE,
    });

    if (!user) {
      throw new Error(
        "Account no longer exists"
      );
    }

    return work(user, t);
  });
}

async function listExpenses(req, res) {
  const {
    page = "1",
    category,
    view = "history",
    start,
    end,
  } = req.query;

  const where = {
    userId: req.user.id,
  };

  const size = 10;

  if (
    !["history", "totals", "report", "csv"].includes(view) ||
    typeof page !== "string" ||
    !/^[1-9]\d{0,9}$/.test(page)
  ) {
    return res.status(400).json({
      message: "Invalid page or view.",
    });
  }

  if (view === "totals") {
    if (!req.user.isPremium) {
      const month = new Date()
        .toLocaleDateString("sv-SE", {
          timeZone: "Asia/Kolkata",
        })
        .slice(0, 7);

      where.createdAt = {
        [Op.gte]: new Date(
          month + "-01T00:00:00+05:30"
        ),
      };
    }

    const day = fn(
      "DATE",
      fn(
        "CONVERT_TZ",
        col("createdAt"),
        db.options.timezone,
        "+05:30"
      )
    );

    const income =
      "category IN ('Salary', 'Income')";

    const days = await Expense.findAll({
      where,

      attributes: [
        [day, "day"],

        [
          literal(
            `SUM(IF(${income}, amount, 0))`
          ),
          "income",
        ],

        [
          literal(
            `SUM(IF(${income}, 0, amount))`
          ),
          "expense",
        ],

        [
          literal(
            `SUM(IF(${income}, 0, 1))`
          ),
          "count",
        ],
      ],

      group: [day],

      order: [[day, "ASC"]],

      raw: true,
    });

    return res.json({
      categories,

      days: days.map((r) => ({
        day: r.day,

        count: Number(r.count),

        income: Math.round(
          Number(r.income) * 100
        ),

        expense: Math.round(
          Number(r.expense) * 100
        ),
      })),
    });
  }

  if (view === "history" && category) {
    if (!categories.includes(category)) {
      return res.status(400).json({
        message: "Invalid category.",
      });
    }

    where.category = category;
  }

  if (view !== "history") {
    if (!req.user.isPremium) {
      return res.status(403).json({
        message: "Premium membership required.",
      });
    }

    if (start || end) {
      const valid = (s) =>
        typeof s === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(s) &&
        Number.isFinite(Date.parse(s)) &&
        new Date(s).toISOString().slice(0, 10) === s;

      if (
        !valid(start) ||
        !valid(end) ||
        start > end
      ) {
        return res.status(400).json({
          message: "Invalid dates.",
        });
      }

      const from = new Date(
        start + "T00:00:00+05:30"
      );

      const until = new Date(
        end + "T00:00:00+05:30"
      );

      until.setUTCDate(
        until.getUTCDate() + 1
      );

      where.createdAt = {
        [Op.gte]: from,
        [Op.lt]: until,
      };
    }
  }

  const direction =
    view === "history" ? "DESC" : "ASC";

  const query = {
    where,

    attributes: fields,

    order: [
      ["createdAt", direction],
      ["id", direction],
    ],
  };

  if (view === "csv") {
    return res.json({
      expenses: await Expense.findAll(query),
    });
  }

  const total = await Expense.count({
    where,
  });

  const last = Math.max(
    1,
    Math.ceil(total / size)
  );

  const current = Math.min(
    Number(page),
    last
  );

  const expenses = await Expense.findAll({
    ...query,

    limit: size,

    offset: (current - 1) * size,
  });

  return res.json({
    expenses,
    categories,
    page: current,
    size,
    total,
    last,
  });
}


async function addExpense(req, res) {
  const { value, error } = readExpense(req.body);

  if (error) {
    return res.status(400).json({
      message: error,
    });
  }

  const expense = await withAccount(
    req.user.id,

    async (user, t) => {
      // Step 1. Create the expense

      const row = await Expense.create(
        {
          ...value,
          userId: user.id,
        },
        {
          transaction: t,
        }
      );

      // Step 2. Update totalExpense

      await changeTotal(
        user,
        row.amount,
        0,
        t
      );

      // Sequelize commits when this succeeds

      return publicExpense(row);
    }
  );

  // Respond only after the transaction commits

  return res.status(201).json({
    expense,
  });
}

async function findOwned(id, userId, t) {
  return Expense.findOne({
    where: {
      id: Number(id),
      userId,
    },

    transaction: t,

    lock: t.LOCK.UPDATE,
  });
}

// ========================================
// UPDATE EXPENSE
// PUT /api/expenses/:id
// ========================================

async function updateExpense(req, res) {
  const { id } = req.params;

  if (!validId(id)) {
    return res.status(400).json({
      message: "Invalid expense ID.",
    });
  }

  const { value, error } = readExpense(req.body);

  if (error) {
    return res.status(400).json({
      message: error,
    });
  }

  const expense = await withAccount(
    req.user.id,

    async (user, t) => {
      // Step 1. Find the existing expense

      const row = await findOwned(
        id,
        user.id,
        t
      );

      if (!row) {
        return null;
      }

      // Step 2. Recalculate totalExpense

      await changeTotal(
        user,
        value.amount,
        row.amount,
        t
      );

      // Step 3. Update the expense

      await row.update(value, {
        transaction: t,
      });

      return publicExpense(row);
    }
  );

  if (!expense) {
    return res.status(404).json({
      message: "Expense not found.",
    });
  }

  return res.status(200).json({
    expense,
  });
}


async function deleteExpense(req, res) {
  const { id } = req.params;

  if (!validId(id)) {
    return res.status(400).json({
      message: "Invalid expense ID.",
    });
  }

  const deleted = await withAccount(
    req.user.id,

    async (user, t) => {
      // Step 1. Find the user's expense

      const row = await findOwned(
        id,
        user.id,
        t
      );

      if (!row) {
        return false;
      }

      // Step 2. Subtract the expense amount

      await changeTotal(
        user,
        0,
        row.amount,
        t
      );

      // Step 3. Delete the expense

      const count = await Expense.destroy({
        where: {
          id: row.id,
          userId: user.id,
        },

        transaction: t,
      });

      // Step 4. Roll back if deletion failed

      if (count !== 1) {
        throw new Error(
          "Expense deletion failed"
        );
      }

      return true;
    }
  );

  if (!deleted) {
    return res.status(404).json({
      message: "Expense not found.",
    });
  }

  // Transaction committed successfully

  return res.status(204).end();
}


module.exports = {
  listExpenses,
  addExpense,
  updateExpense,
  deleteExpense,
};