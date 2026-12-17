const { DataTypes } = require("sequelize");
const db = require("../config/database");

const User = db.define("User", {
  name: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
}, {
  tableName: "users",
  defaultScope: {
    attributes: { exclude: ["passwordHash"] },
  },
  scopes: {
    forLogin: {
      attributes: ["id", "name", "email", "passwordHash"],
    },
  },
});

module.exports = User;