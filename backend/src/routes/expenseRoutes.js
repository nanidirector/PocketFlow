const express = require("express");

// Import JWT authentication middleware
const {
  requireUser,
} = require("../middleware/authMiddleware");

// Import expense controllers
const {
  addExpense,
  listExpenses,
  deleteExpense,
} = require("../controllers/expenseController");

const router = express.Router();

// =========================================
// PROTECT ALL EXPENSE ROUTES USING JWT
// =========================================

router.use(requireUser);

// =========================================
// ADD EXPENSE
// =========================================

router.post("/", addExpense);

// =========================================
// FETCH USER EXPENSES
// =========================================

router.get("/", listExpenses);

// =========================================
// DELETE EXPENSE
// =========================================

router.delete("/:id", deleteExpense);

// =========================================
// EXPORT ROUTER
// =========================================

module.exports = router;