const jwt = require("jsonwebtoken");
const { randomUUID } = require("node:crypto");

// =========================================
// JWT CONFIGURATION
// =========================================

const JWT_SECRET = process.env.JWT_SECRET;

const JWT_EXPIRES_IN = "1h";

const JWT_ISSUER = "pocketflow-api";

const JWT_AUDIENCE = "pocketflow-web";

// Validate secret key
if (
  !JWT_SECRET ||
  !/^[a-fA-F0-9]{64}$/.test(JWT_SECRET)
) {
  throw new Error(
    "Set a valid 64-character hexadecimal JWT_SECRET in backend/.env"
  );
}

const secretKey = Buffer.from(JWT_SECRET, "hex");

// =========================================
// GENERATE ACCESS TOKEN
// =========================================

function generateAccessToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      name: user.name,
    },

    secretKey,

    {
      algorithm: "HS256",
      expiresIn: JWT_EXPIRES_IN,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      jwtid: randomUUID(),
    }
  );
}

// =========================================
// VERIFY ACCESS TOKEN
// =========================================

function verifyAccessToken(token) {
  const decoded = jwt.verify(
    token,
    secretKey,
    {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );

  // Validate the decoded user ID
  if (
    !Number.isSafeInteger(decoded.userId) ||
    decoded.userId <= 0 ||
    !Number.isInteger(decoded.exp)
  ) {
    throw new jwt.JsonWebTokenError(
      "Invalid token payload"
    );
  }

  return decoded;
}

// =========================================
// EXPORT FUNCTIONS
// =========================================

module.exports = {
  generateAccessToken,
  verifyAccessToken,
};