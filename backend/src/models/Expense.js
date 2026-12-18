const { DataTypes } = require("sequelize");

const db = require("../config/database");

const User = require("./User");

// ==========================================
// EXPENSE MODEL
// ==========================================

const Expense = db.define(

  "Expense",

  {
    userId: {
      type: DataTypes.INTEGER,

      allowNull: false,
    },

    amount: {
      type: DataTypes.DECIMAL(11, 2),

      allowNull: false,
    },

    description: {
      type: DataTypes.STRING(160),

      allowNull: false,
    },

    category: {
      type: DataTypes.STRING(32),

      allowNull: false,
    },
  },

  {
    tableName: "expenses",

    // ==========================================
    // DATABASE INDEXES
    // ==========================================

    indexes: [

      // Existing expense history index.

      {
        fields: [
          "userId",
          "createdAt",
          "id",
        ],
      },

      // New leaderboard optimization index.

      {
        name: "idx_expenses_user_amount",

        fields: [
          "userId",
          "amount",
        ],
      },
    ],
  }
);

// ==========================================
// MODEL ASSOCIATIONS
// ==========================================

User.hasMany(Expense, {
  foreignKey: "userId",

  onDelete: "CASCADE",
});

Expense.belongsTo(User, {
  foreignKey: "userId",

  onDelete: "CASCADE",
});

module.exports = Expense;