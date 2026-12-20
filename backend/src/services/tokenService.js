const jwt = require("jsonwebtoken");

const {
  randomUUID,
} = require("node:crypto");

const JWT_SECRET = process.env.JWT_SECRET;

const JWT_EXPIRES_IN = "1h";

const JWT_ISSUER = "pocketflow-api";

const JWT_AUDIENCE = "pocketflow-web";

if (
  !JWT_SECRET ||
  !/^[a-fA-F0-9]{64}$/.test(JWT_SECRET)
) {
  throw new Error(
    "Set a valid 64-character hexadecimal JWT_SECRET in backend/.env"
  );
}

const secretKey = Buffer.from(
  JWT_SECRET,
  "hex"
);

function validSession(userId, version) {
  return (
    Number.isSafeInteger(userId) &&
    userId > 0 &&
    Number.isSafeInteger(version) &&
    version >= 0
  );
}

function generateAccessToken(user) {
  if (
    !validSession(
      user?.id,
      user?.sessionVersion
    )
  ) {
    throw new Error(
      "Login requires a valid user ID and sessionVersion."
    );
  }

  return jwt.sign(
    {
      userId: user.id,
      sessionVersion: user.sessionVersion,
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

  if (
    !validSession(
      decoded.userId,
      decoded.sessionVersion
    ) ||
    !Number.isSafeInteger(decoded.exp)
  ) {
    throw new jwt.JsonWebTokenError(
      "Invalid token payload"
    );
  }

  return decoded;
}

module.exports = {
  generateAccessToken,
  verifyAccessToken,
};