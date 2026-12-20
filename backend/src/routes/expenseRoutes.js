const express = require("express");

const {
  requireUser,
} = require("../middleware/authMiddleware");

const {
  listExpenses,
  addExpense,
  updateExpense,
  deleteExpense,
} = require("../controllers/expenseController");

const router = express.Router();

// Protect all expense routes

router.use(requireUser);

// Get expenses

router.get("/", listExpenses);

// Add expense

router.post("/", addExpense);

// Update expense

router.put("/:id", updateExpense);

// Delete expense

router.delete("/:id", deleteExpense);

module.exports = router;