const jwt = require("jsonwebtoken");

const User = require("../models/User");

const {
  verifyAccessToken,
} = require("../services/tokenService");

// =========================================
// JWT AUTHENTICATION MIDDLEWARE
// =========================================

async function requireUser(req, res, next) {
  try {
    // Extract Authorization header
    const authorization = req.get("Authorization");

    if (!authorization) {
      return res.status(401).json({
        message: "Authentication token is missing.",
      });
    }

    // Extract Bearer token
    const match = authorization.match(
      /^Bearer\s+(\S+)$/i
    );

    if (!match) {
      return res.status(401).json({
        message: "Invalid authorization format.",
      });
    }

    const token = match[1];

    // Verify JWT
    const decoded = verifyAccessToken(token);

    // Find authenticated user in database
    const user = await User.findByPk(
      decoded.userId,
      {
        attributes: [
          "id",
          "name",
          "email",
        ],
      }
    );

    // Handle deleted or missing users
    if (!user) {
      return res.status(401).json({
        message: "User account no longer exists.",
      });
    }

    // Attach authenticated user to request
    req.user = user;

    // Continue to controller
    return next();

  } catch (error) {
    // Handle expired token
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        message: "Session expired. Please log in again.",
      });
    }

    // Handle invalid or tampered token
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    // Send unexpected errors to error middleware
    return next(error);
  }
}

module.exports = {
  requireUser,
};