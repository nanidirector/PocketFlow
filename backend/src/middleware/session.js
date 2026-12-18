const { randomBytes, createHash } = require("node:crypto");
const { Op } = require("sequelize");
const Session = require("../models/Session");
const User = require("../models/User");

const cookieName = "pf_session";

const lifetime = 7 * 24 * 60 * 60 * 1000;

const options = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/api",
};

// Convert session token into a SHA-256 hash
function hash(token) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

// Read the session cookie from the request
function readHash(req) {
  const entry = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(cookieName + "="));

  const token = entry?.slice(cookieName.length + 1);

  return token && /^[a-f0-9]{64}$/.test(token)
    ? hash(token)
    : null;
}

// Create a session after successful login
async function createSession(req, res, userId) {
  const previous = readHash(req);

  const expired = {
    expiresAt: {
      [Op.lte]: new Date(),
    },
  };

  await Session.destroy({
    where: previous
      ? {
          [Op.or]: [
            expired,
            { tokenHash: previous },
          ],
        }
      : expired,
  });

  const token = randomBytes(32).toString("hex");

  await Session.create({
    tokenHash: hash(token),
    userId,
    expiresAt: new Date(Date.now() + lifetime),
  });

  res.cookie(cookieName, token, {
    ...options,
    maxAge: lifetime,
  });
}

// Protect authenticated routes
async function requireUser(req, res, next) {
  const tokenHash = readHash(req);

  const session =
    tokenHash &&
    (await Session.findOne({
      where: {
        tokenHash,
        expiresAt: {
          [Op.gt]: new Date(),
        },
      },

      include: [
        {
          model: User,
          attributes: ["id", "name", "email"],
        },
      ],
    }));

  if (!session?.User) {
    return res.status(401).json({
      message: "Please log in again.",
    });
  }

  const expected = req.get("X-PocketFlow-User");

  if (expected && expected !== String(session.userId)) {
    return res.status(401).json({
      message: "Account changed. Please reload.",
    });
  }

  req.user = session.User;

  next();
}

// Logout the current user
async function logout(req, res) {
  const tokenHash = readHash(req);

  if (tokenHash) {
    await Session.destroy({
      where: { tokenHash },
    });
  }

  res.clearCookie(cookieName, options);

  return res.status(204).end();
}

module.exports = {
  createSession,
  requireUser,
  logout,
};