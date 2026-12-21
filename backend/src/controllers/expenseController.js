const { Op, fn, col, literal } = require("sequelize");
const db = require("../config/database");
const User = require("../models/User");
const Expense = require("../models/Expense");
const { readExpense, categories } = require("../services/expenseInput");

const fields = [
  "id",
  "type",
  "amount",
  "description",
  "category",
  "note",
  "createdAt"
];

const allowedSizes = ["5", "8", "10", "20", "30", "40"];

function publicExpense(row) {
  return Object.fromEntries(
    fields.map(key => [key, row[key]])
  );
}

function validId(id) {
  return (
    /^[1-9]\d{0,9}$/.test(id) &&
    Number(id) <= 2147483647
  );
}

function paise(amount) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(
    String(amount)
  );

  if (!match) {
    throw new Error("Invalid stored amount");
  }

  return (
    BigInt(match[1]) * 100n +
    BigInt((match[2] || "").padEnd(2, "0"))
  );
}

async function changeTotal(
  user,
  added,
  removed,
  transaction
) {
  const totals = {};

  for (const type of ["expense", "income"]) {
    const field =
      type === "income"
        ? "totalIncome"
        : "totalExpense";

    let next = paise(user[field]);

    if (added?.type === type) {
      next += paise(added.amount);
    }

    if (removed?.type === type) {
      next -= paise(removed.amount);
    }

    if (next < 0n) {
      throw new Error(
        "Inconsistent account totals"
      );
    }

    totals[field] =
      String(next / 100n) +
      "." +
      String(next % 100n).padStart(2, "0");
  }

  await user.update(
    totals,
    { transaction }
  );
}

async function withAccount(userId, work) {
  return db.transaction(async transaction => {
    const user = await User.findByPk(userId, {
      attributes: [
  "id",
  "totalExpense",
  "totalIncome"
],
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (!user) {
      throw new Error("Account no longer exists");
    }

    return work(user, transaction);
  });
}

function validDate(value) {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

async function listExpenses(req, res) {
  const {
    page = "1",
    category,
    view = "history",
    start,
    end
  } = req.query;

  const requestedSize = req.query.size ?? "10";

  if (!allowedSizes.includes(requestedSize)) {
    return res.status(400).json({
      message: "Choose 5, 8, 10, 20, 30 or 40 rows per page."
    });
  }

  const size = Number(requestedSize);

  if (
    !["history", "totals", "report", "csv"].includes(view) ||
    typeof page !== "string" ||
    !/^[1-9]\d{0,9}$/.test(page)
  ) {
    return res.status(400).json({
      message: "Invalid page or view."
    });
  }

  const where = {
    userId: req.user.id
  };

  if (view === "totals") {
    if (!req.user.isPremium) {
      const month = new Date()
        .toLocaleDateString("sv-SE", {
          timeZone: "Asia/Kolkata"
        })
        .slice(0, 7);

      where.createdAt = {
        [Op.gte]: new Date(
          month + "-01T00:00:00+05:30"
        )
      };
    }
    const summary = await User.findByPk(
  req.user.id,
  {
    attributes: [
      ["totalIncome", "income"],
      ["totalExpense", "expense"],
      [
        literal("totalIncome - totalExpense"),
        "balance"
      ]
    ],
    raw: true
  }
);
    const day = fn(
      "DATE",
      fn(
        "CONVERT_TZ",
        col("createdAt"),
        db.options.timezone,
        "+05:30"
      )
    );

    const income = "type = 'income'";

    const days = await Expense.findAll({
      where,
      attributes: [
        [day, "day"],
        [
          literal(`SUM(IF(${income}, amount, 0))`),
          "income"
        ],
        [
          literal(`SUM(IF(${income}, 0, amount))`),
          "expense"
        ],
        [
          literal(`SUM(IF(${income}, 0, 1))`),
          "count"
        ]
      ],
      group: [day],
      order: [[day, "ASC"]],
      raw: true
    });

   return res.status(200).json({
  categories,
  summary,

  days: days.map(row => ({
    day: row.day,
    count: Number(row.count),

    income: Math.round(
      Number(row.income) * 100
    ),

    expense: Math.round(
      Number(row.expense) * 100
    )
  }))
});
  }

  if (view === "history" && category) {
    if (!categories.includes(category)) {
      return res.status(400).json({
        message: "Invalid category."
      });
    }

    where.category = category;
  }

  if (view !== "history") {
    if (!req.user.isPremium) {
      return res.status(403).json({
        message: "Premium membership required."
      });
    }

    if (start || end) {
      if (
        !validDate(start) ||
        !validDate(end) ||
        start > end
      ) {
        return res.status(400).json({
          message: "Invalid dates."
        });
      }

      const from = new Date(
        start + "T00:00:00+05:30"
      );

      const until = new Date(
        end + "T00:00:00+05:30"
      );

      until.setUTCDate(until.getUTCDate() + 1);

      where.createdAt = {
        [Op.gte]: from,
        [Op.lt]: until
      };
    }
  }

  const direction = view === "history" ? "DESC" : "ASC";

  const query = {
    where,
    attributes: fields,
    order: [
      ["createdAt", direction],
      ["id", direction]
    ]
  };

  if (view === "csv") {
    const expenses = await Expense.findAll(query);

    return res.status(200).json({
      expenses
    });
  }

  const total = await Expense.count({
    where
  });

  const last = Math.max(
    1,
    Math.ceil(total / size)
  );

  const current = Math.min(
    Number(page),
    last
  );

  const offset = (current - 1) * size;

  const expenses = await Expense.findAll({
    ...query,
    limit: size,
    offset
  });

  return res.status(200).json({
    expenses,
    categories,
    page: current,
    size,
    total,
    last
  });
}

async function addExpense(req, res) {
  const { value, error } = readExpense(req.body);

  if (error) {
    return res.status(400).json({
      message: error
    });
  }

  const expense = await withAccount(
    req.user.id,
    async (user, transaction) => {
      const row = await Expense.create(
        {
          ...value,
          userId: user.id
        },
        {
          transaction
        }
      );

      await changeTotal(
  user,
  row,
  null,
  transaction
);

      return publicExpense(row);
    }
  );

  return res.status(201).json({
    expense
  });
}

async function findOwned(id, userId, transaction) {
  return Expense.findOne({
    where: {
      id: Number(id),
      userId
    },
    transaction,
    lock: transaction.LOCK.UPDATE
  });
}

async function updateExpense(req, res) {
  const { id } = req.params;

  if (!validId(id)) {
    return res.status(400).json({
      message: "Invalid expense ID."
    });
  }

  const { value, error } = readExpense(req.body);

  if (error) {
    return res.status(400).json({
      message: error
    });
  }

  const expense = await withAccount(
    req.user.id,
    async (user, transaction) => {
      const row = await findOwned(
        id,
        user.id,
        transaction
      );

      if (!row) {
        return null;
      }

     await changeTotal(
  user,
  value,
  row,
  transaction
);

      await row.update(value, {
        transaction
      });

      return publicExpense(row);
    }
  );

  if (!expense) {
    return res.status(404).json({
      message: "Expense not found."
    });
  }

  return res.status(200).json({
    expense
  });
}

async function deleteExpense(req, res) {
  const { id } = req.params;

  if (!validId(id)) {
    return res.status(400).json({
      message: "Invalid expense ID."
    });
  }

  const deleted = await withAccount(
    req.user.id,
    async (user, transaction) => {
      const row = await findOwned(
        id,
        user.id,
        transaction
      );

      if (!row) {
        return false;
      }

      await changeTotal(
  user,
  null,
  row,
  transaction
);

      const count = await Expense.destroy({
        where: {
          id: row.id,
          userId: user.id
        },
        transaction
      });

      if (count !== 1) {
        throw new Error("Expense deletion failed");
      }

      return true;
    }
  );

  if (!deleted) {
    return res.status(404).json({
      message: "Expense not found."
    });
  }

  return res.status(204).end();
}

module.exports = {
  listExpenses,
  addExpense,
  updateExpense,
  deleteExpense
};