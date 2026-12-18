const db = require("../config/database");

const User = require("../models/User");

const Expense = require("../models/Expense");

const {
  readExpense,
  categories,
} = require("../services/expenseInput");

// ==========================================
// EXPENSE RESPONSE FIELDS
// ==========================================

const fields = [
  "id",
  "amount",
  "description",
  "category",
  "createdAt",
];

// ==========================================
// GET ALL EXPENSES OF LOGGED-IN USER
// ==========================================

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

// ==========================================
// ADD NEW EXPENSE
// ==========================================

async function addExpense(req, res) {

  // Validate the incoming expense.

  const {
    value,
    error,
  } = readExpense(req.body);

  if (error) {
    return res.status(400).json({
      message: error,
    });
  }

  // Get the authenticated user's ID.

  const userId = req.user.id;

  // ======================================
  // START DATABASE TRANSACTION
  // ======================================

  const row = await db.transaction(

    async (transaction) => {

      // STEP 1
      // Atomically increase the user's total.

      await User.increment(
        "totalExpense",

        {
          by: Number(value.amount),

          where: {
            id: userId,
          },

          transaction,
        }
      );

      // STEP 2
      // Insert the expense into the database.

      const expense = await Expense.create(

        {
          ...value,
          userId,
        },

        {
          transaction,
        }
      );

      // Returning successfully commits
      // both database operations.

      return expense;
    }
  );

  // ======================================
  // PREPARE FRONTEND RESPONSE
  // ======================================

  const expense = Object.fromEntries(
    fields.map(key => [
      key,
      row[key],
    ])
  );

  return res.status(201).json({
    expense,
  });
}

// ==========================================
// DELETE EXPENSE
// ==========================================

async function deleteExpense(req, res) {

  const { id } = req.params;

  const userId = req.user.id;

  // Validate the expense ID.

  if (
    !/^[1-9]\d{0,9}$/.test(id) ||
    Number(id) > 2147483647
  ) {
    return res.status(400).json({
      message: "Invalid expense ID.",
    });
  }

  // ======================================
  // START DATABASE TRANSACTION
  // ======================================

  const deleted = await db.transaction(

    async (transaction) => {

      // STEP 1
      // Find the expense belonging to this user.
      // Lock it during deletion.

      const expense = await Expense.findOne({

        where: {
          id: Number(id),
          userId,
        },

        attributes: [
          "id",
          "amount",
        ],

        transaction,

        lock: transaction.LOCK.UPDATE,
      });

      // The expense may have already been
      // deleted or may belong to another user.

      if (!expense) {
        return false;
      }

      // STEP 2
      // Deduct the original expense amount.

      await User.decrement(
        "totalExpense",

        {
          by: Number(expense.amount),

          where: {
            id: userId,
          },

          transaction,
        }
      );

      // STEP 3
      // Delete the expense.

      await expense.destroy({
        transaction,
      });

      // Commit both operations.

      return true;
    }
  );

  // ======================================
  // EXPENSE NOT FOUND
  // ======================================

  if (!deleted) {
    return res.status(404).json({
      message: "Expense not found.",
    });
  }

  // ======================================
  // SUCCESSFUL DELETE
  // ======================================

  return res.status(204).end();
}

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  listExpenses,
  addExpense,
  deleteExpense,
};