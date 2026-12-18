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


    totalExpense: {
      type: DataTypes.DECIMAL(22, 2),

      allowNull: false,

      defaultValue: "0.00",
    },
  },

  {
    tableName: "users",


    indexes: [
      {
        name: "idx_users_leaderboard",

        fields: [
          {
            name: "totalExpense",
            order: "DESC",
          },

          "id",
        ],
      },
    ],


    defaultScope: {
      attributes: {
        exclude: ["passwordHash"],
      },
    },

    scopes: {
      forLogin: {
        attributes: [
          "id",
          "name",
          "email",
          "passwordHash",
          "isPremium",
        ],
      },
    },
  }
);

module.exports = User;