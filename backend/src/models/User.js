const { DataTypes } = require("sequelize");

const db = require("../config/database");


const User = db.define(
  "User",

  {
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },

    email: {
      type: DataTypes.STRING(254),
      allowNull: false,
      unique: true,
    },

    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    isPremium: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },

    totalIncome: {
  type: DataTypes.DECIMAL(22, 2),
  allowNull: false,
  defaultValue: "0.00"
},
    totalExpense: {
      type: DataTypes.DECIMAL(22, 2),
      allowNull: false,
      defaultValue: "0.00",
    },
    resetTokenHash: {
  type: DataTypes.CHAR(64),
  allowNull: true,
  unique: true,
},

resetExpiresAt: {
  type: DataTypes.DATE(3),
  allowNull: true,
},

sessionVersion: {
  type: DataTypes.INTEGER,
  allowNull: false,
  defaultValue: 0,
},
phone: {
  type: DataTypes.STRING(10),
  allowNull: true
},

termsAcceptedAt: {
  type: DataTypes.DATE,
  allowNull: true
},
  },

  {
    tableName: "users",

    // PREMIUM LEADERBOARD INDEX

    indexes: [
      {
        name: "idx_premium_ranking",

        fields: [
          "isPremium",

          {
            name: "totalExpense",
            order: "DESC",
          },

          "id",

          "name",
        ],
      },
    ],

    // DEFAULT QUERY SECURITY

   defaultScope: {
  attributes: {
    exclude: [
      "passwordHash",
      "resetTokenHash",
      "resetExpiresAt",
      "sessionVersion",
      "phone",
      "termsAcceptedAt"
    ]
  }
},

    // LOGIN QUERY

    scopes: {
  forLogin: {
    attributes: [
      "id",
      "name",
      "email",
      "passwordHash",
      "isPremium",
      "sessionVersion",
    ],
  },
},
  }
);


module.exports = User;