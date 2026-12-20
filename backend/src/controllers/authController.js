const { isEmail } = require("validator");

const User = require("../models/User");

const {
  hashPassword,
  verifyPassword,
} = require("../services/passwordService");

const {
  generateAccessToken,
} = require("../services/tokenService");

// =========================================
// PUBLIC USER INFORMATION
// =========================================

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isPremium:
      user.isPremium === true ||
      user.isPremium === 1,
  };
}

// =========================================
// VALIDATE CREDENTIALS
// =========================================

function readCredentials(body) {
  const email =
    typeof body?.email === "string"
      ? body.email.trim().toLowerCase()
      : "";

  const password = body?.password;

  if (email.length > 254 || !isEmail(email)) {
    return null;
  }

  if (
    typeof password !== "string" ||
    !password.trim()
  ) {
    return null;
  }

  return { email, password };
}

// =========================================
// SIGNUP CONTROLLER
// =========================================

async function signup(req, res) {
  const name =
    typeof req.body?.name === "string"
      ? req.body.name.trim()
      : "";

  const credentials = readCredentials(req.body);

  if (
    !name ||
    name.length > 100 ||
    !credentials
  ) {
    return res.status(400).json({
      message: "Check your name, email and password.",
    });
  }

  const { email, password } = credentials;

  if ([...password].length < 8) {
    return res.status(400).json({
      message: "Use at least 8 characters.",
    });
  }

  // Hash password using Argon2

  const passwordHash = await hashPassword(password);

  // Every new user starts with free membership.
  // The existing error handler handles duplicate email.

  await User.create({
    name,
    email,
    passwordHash,
    isPremium: false,
  });

  return res.status(201).json({
    message: "Account created successfully",
  });
}

// =========================================
// LOGIN CONTROLLER
// =========================================

async function login(req, res) {
  const credentials = readCredentials(req.body);

  if (!credentials) {
    return res.status(400).json({
      message: "Enter a valid email and password.",
    });
  }

  const { email, password } = credentials;

  // Find registered user

  const user = await User.scope("forLogin").findOne({
    where: { email },
  });

  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  // Verify password

  const matches = await verifyPassword(
    user.passwordHash,
    password
  );

  if (!matches) {
    return res.status(401).json({
      message: "User not authorized",
    });
  }

  // Prepare public user details

  const profile = publicUser(user);

  // Generate JWT

  const token = await generateAccessToken({
  ...profile,
  sessionVersion: user.sessionVersion,
});

  return res.status(200).json({
    message: "User login successful",
    token,
    user: profile,
  });
}

// =========================================
// GET CURRENT USER
// =========================================

function me(req, res) {
  return res.json({
    user: publicUser(req.user),
  });
}

// =========================================
// LOGOUT CONTROLLER
// =========================================

function logout(req, res) {
  // Clear any legacy session cookie

  res.clearCookie("pf_session", {
    path: "/api",
  });

  return res.status(204).end();
}

// =========================================
// EXPORT CONTROLLERS
// =========================================

module.exports = {
  signup,
  login,
  me,
  logout,
};