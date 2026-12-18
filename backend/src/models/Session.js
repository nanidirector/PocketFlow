const { DataTypes } = require("sequelize");
const db = require("../config/database");
const User = require("./User");

const Session = db.define(
  "Session",
  {
    tokenHash: {
      type: DataTypes.CHAR(64),
      primaryKey: true,
      allowNull: false,
    },

    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    tableName: "sessions",
    timestamps: false,

    indexes: [
      {
        fields: ["expiresAt"],
      },
    ],
  }
);

User.hasMany(Session, {
  foreignKey: "userId",
  onDelete: "CASCADE",
});

Session.belongsTo(User, {
  foreignKey: "userId",
  onDelete: "CASCADE",
});

module.exports = Session;