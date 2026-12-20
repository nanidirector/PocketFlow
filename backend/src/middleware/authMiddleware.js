const User = require("../models/User");

const {
  verifyAccessToken,
} = require("../services/tokenService");

async function requireUser(req, res, next) {
  const header = req.get("Authorization");

  if (!header) {
    return res.status(401).json({
      message: "Authentication token is missing.",
    });
  }

  const match = /^Bearer\s+(\S+)$/i.exec(header);

  if (!match) {
    return res.status(401).json({
      message: "Use a Bearer token.",
    });
  }

  let decoded;

  try {
    decoded = await verifyAccessToken(match[1]);

  } catch {
    return res.status(401).json({
      message: "Session expired. Please log in again.",
    });
  }

  if (
    !Number.isSafeInteger(decoded?.userId) ||
    decoded.userId < 1
  ) {
    return res.status(401).json({
      message: "Invalid authentication token.",
    });
  }

  const user = await User.findByPk(
    decoded.userId,
    {
      attributes: [
        "id",
        "name",
        "email",
        "isPremium",
        "sessionVersion",
      ],
    }
  );

  if (
    !user ||
    decoded.sessionVersion  !==
      user.sessionVersion
  ) {
    return res.status(401).json({
      message: "Session expired. Please log in again.",
    });
  }

  req.user = user;

  return next();
}

module.exports = {
  requireUser,
};