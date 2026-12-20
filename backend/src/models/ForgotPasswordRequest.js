const { DataTypes } = require("sequelize");
const db = require("../config/database");
const User = require("./User");

const ForgotPasswordRequest = db.define(
  "ForgotPasswordRequest",
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
    },

    userId: {
      type: User.rawAttributes.id.type,
      allowNull: false,
    },

    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },

    tokenHash: {
      type: DataTypes.CHAR(64),
      allowNull: false,
    },

    expiresAt: {
      type: DataTypes.DATE(3),
      allowNull: false,
    },
  },
  {
    tableName: "ForgotPasswordRequests",

    indexes: [
      {
        fields: ["userId", "isActive"],
      },
    ],
  }
);

const relation = {
  foreignKey: "userId",
  onDelete: "CASCADE",
};

User.hasMany(
  ForgotPasswordRequest,
  relation
);

ForgotPasswordRequest.belongsTo(
  User,
  relation
);

module.exports = ForgotPasswordRequest;