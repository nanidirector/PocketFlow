const { randomUUID } = require("node:crypto");

const { DataTypes } = require("sequelize");

const db = require("../config/database");

const User = require("./User");

// =========================================
// ALLOWED ORDER STATUSES
// =========================================

const STATUSES = [
  "PENDING",
  "SUCCESSFUL",
  "FAILED",
];

// =========================================
// ORDER MODEL
// =========================================

const Order = db.define(

  "Order",

  {

    // Primary key

    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    // Unique order ID sent to Cashfree

    orderId: {
      type: DataTypes.STRING(45),

      allowNull: false,

      unique: true,

      defaultValue: () => "pf_" + randomUUID(),
    },

    // Foreign key referencing the logged-in user

    userId: {
      type: DataTypes.INTEGER,

      allowNull: false,
    },

    // Premium membership amount

    amount: {
      type: DataTypes.DECIMAL(10, 2),

      allowNull: false,

      validate: {
        min: 1,
      },
    },

    // Payment currency

    currency: {
      type: DataTypes.CHAR(3),

      allowNull: false,

      defaultValue: "INR",
    },

    // Current payment status

    status: {
      type: DataTypes.ENUM(...STATUSES),

      allowNull: false,

      defaultValue: "PENDING",

      validate: {
        isIn: [STATUSES],
      },
    },

    // Time when payment was verified successfully

    paidAt: {
      type: DataTypes.DATE,

      allowNull: true,

      defaultValue: null,
    },

  },

  {

    // MySQL table name

    tableName: "orders",

    // Automatically maintain createdAt and updatedAt

    timestamps: true,

    // Improve user-specific order lookups

    indexes: [
      {
        fields: ["userId", "status"],
      },
    ],

  }

);

// =========================================
// USER AND ORDER ASSOCIATIONS
// =========================================

// One user can create multiple orders

User.hasMany(Order, {

  as: "orders",

  foreignKey: "userId",

  onDelete: "RESTRICT",

  onUpdate: "CASCADE",

});

// Every order belongs to one user

Order.belongsTo(User, {

  as: "user",

  foreignKey: "userId",

  onDelete: "RESTRICT",

  onUpdate: "CASCADE",

});

// =========================================
// EXPORT ORDER MODEL
// =========================================

module.exports = Order;