const User = require("../models/User");

const {
  verifyAccessToken,
} = require("../services/tokenService");

// =========================================
// JWT AUTHENTICATION MIDDLEWARE
// =========================================

async function requireUser(req, res, next) {
  // Extract Authorization header

  const header = req.get("Authorization");

  if (!header) {
    return res.status(401).json({
      message: "Authentication token is missing.",
    });
  }

  // Validate Bearer token format

  const match = /^Bearer\s+(\S+)$/i.exec(header);

  if (!match) {
    return res.status(401).json({
      message: "Use a Bearer token.",
    });
  }

  let decoded;

  try {
    // Verify JWT

    decoded = await verifyAccessToken(match[1]);

  } catch {
    return res.status(401).json({
      message: "Session expired. Please log in again.",
    });
  }

  // Validate decoded user ID

  if (
    !Number.isSafeInteger(decoded?.userId) ||
    decoded.userId < 1
  ) {
    return res.status(401).json({
      message: "Invalid authentication token.",
    });
  }

  // =========================================
  // FETCH CURRENT USER FROM DATABASE
  // =========================================

  // Membership can change while JWT is valid.
  // Always retrieve the latest membership status.

  const user = await User.findByPk(
    decoded.userId,
    {
      attributes: [
        "id",
        "name",
        "email",
        "isPremium",
      ],
    }
  );

  if (!user) {
    return res.status(401).json({
      message:
        "Account unavailable. Please log in again.",
    });
  }

  // Attach authenticated user to request

  req.user = user;

  // Continue to controller

  return next();
}

// =========================================
// EXPORT MIDDLEWARE
// =========================================

module.exports = {
  requireUser,
};