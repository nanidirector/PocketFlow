const { UniqueConstraintError } = require("sequelize");

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof UniqueConstraintError) {
    return res.status(409).json({ message: "User already exists" });
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON." });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Request is too large." });
  }

  // Never log passwords, request bodies or SQL parameter values.
  console.error("Request failed", error.name);
  return res.status(500).json({ message: "Something went wrong. Please try again." });
}

module.exports = errorHandler;