const db = require("../config/database");
const User = require("../models/User");
const Expense = require("../models/Expense");

const {
  readExpense,
  categories,
} = require("../services/expenseInput");

// ========================================
// EXPENSE RESPONSE FIELDS
// ========================================

const fields = [
  "id",
  "amount",
  "description",
  "category",
  "createdAt",
];

// ========================================
// FORMAT EXPENSE RESPONSE
// ========================================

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
  const expenses = await Expense.findAll({
    where: {
      userId: req.user.id,
    },

    attributes: fields,

    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
  });

  return res.status(200).json({
    expenses,
    categories,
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