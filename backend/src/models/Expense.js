const { DataTypes } = require("sequelize");
const db = require("../config/database");
const User = require("./User");

const Expense = db.define(
  "Expense",
  {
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

    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    tableName: "expenses",
  }
);

User.hasMany(Expense, {
  foreignKey: "userId",
});

Expense.belongsTo(User, {
  foreignKey: "userId",
});

module.exports = Expense;