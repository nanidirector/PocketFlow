const Expense = require("../models/Expense");

const {
  readExpense,
  categories,
} = require("../services/expenseInput");

// Add a new expense
async function addExpense(req, res) {
  const { value, error } = readExpense(req.body);

  // Handle validation errors
  if (error) {
    return res.status(400).json({
      message: error,
    });
  }

  // Store expense in the database
  const expense = await Expense.create({
    ...value,
    userId: req.user.id,
  });

  return res.status(201).json({
    message: "Expense added successfully",

    expense: {
      id: expense.id,
      amount: expense.amount,
      description: expense.description,
      category: expense.category,
      createdAt: expense.createdAt,
    },
  });
}

// Fetch all expenses of the logged-in user
async function listExpenses(req, res) {
  const expenses = await Expense.findAll({
    where: {
      userId: req.user.id,
    },

    attributes: [
      "id",
      "amount",
      "description",
      "category",
      "createdAt",
    ],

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

// Delete an expense
async function deleteExpense(req, res) {
  const id = req.params.id;

  // Validate expense ID
  if (
    !/^[1-9]\d{0,9}$/.test(id) ||
    Number(id) > 2147483647
  ) {
    return res.status(400).json({
      message: "Invalid expense ID.",
    });
  }

  // Delete only the authenticated user's expense
  const deleted = await Expense.destroy({
    where: {
      id: Number(id),
      userId: req.user.id,
    },
  });

  // Handle missing expenses
  if (!deleted) {
    return res.status(404).json({
      message: "Expense not found.",
    });
  }

  return res.status(204).end();
}

module.exports = {
  addExpense,
  listExpenses,
  deleteExpense,
};