const { DataTypes } = require("sequelize");

const db = require("../config/database");

const User = require("./User");

const Expense = db.define(
  "Expense",
  {
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },

    type: {
      type: DataTypes.ENUM("expense", "income"),
      allowNull: false,
      defaultValue: "expense"
    },

    amount: {
      type: DataTypes.DECIMAL(11, 2),
      allowNull: false
    },

    description: {
      type: DataTypes.STRING(160),
      allowNull: false
    },

    category: {
      type: DataTypes.STRING(32),
      allowNull: false
    },

    note: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  },

  {
    tableName: "expenses",

    indexes: [
      {
        fields: [
          "userId",
          "createdAt",
          "id"
        ]
      }
    ]
  }
);

User.hasMany(Expense, {
  foreignKey: "userId",
  onDelete: "CASCADE"
});

Expense.belongsTo(User, {
  foreignKey: "userId",
  onDelete: "CASCADE"
});

module.exports = Expense;