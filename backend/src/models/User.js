const { DataTypes } = require("sequelize");

const db = require("../config/database");

// =========================================
// USER MODEL
// =========================================

const User = db.define(

  "User",

  {

    // User's full name

    name: {
      type: DataTypes.STRING(100),

      allowNull: false,
    },

    // User's email address

    email: {
      type: DataTypes.STRING(254),

      allowNull: false,

      unique: true,
    },

    // Argon2 hashed password

    passwordHash: {
      type: DataTypes.STRING,

      allowNull: false,
    },

    // Premium membership status

    isPremium: {
      type: DataTypes.BOOLEAN,

      allowNull: false,

      defaultValue: false,
    },

  },

  {

    // =========================================
    // TABLE CONFIGURATION
    // =========================================

    tableName: "users",

    timestamps: true,

    // =========================================
    // DEFAULT SCOPE
    // =========================================

    // Exclude passwordHash from ordinary queries

    defaultScope: {

      attributes: {

        exclude: ["passwordHash"],

      },

    },

    // =========================================
    // CUSTOM SCOPES
    // =========================================

    scopes: {

      // Include passwordHash when verifying login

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

// =========================================
// EXPORT USER MODEL
// =========================================

module.exports = User;