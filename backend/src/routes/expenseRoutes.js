const express = require("express");

const {
  requireUser,
} = require("../middleware/session");

const {
  addExpense,
  listExpenses,
  deleteExpense,
} = require("../controllers/expenseController");

const router = express.Router();

// Protect all expense routes
router.use(requireUser);

// Add a new expense
router.post("/", addExpense);

// Retrieve all expenses
router.get("/", listExpenses);

// Delete a specific expense
router.delete("/:id", deleteExpense);

module.exports = router;