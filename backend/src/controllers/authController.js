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
// VALIDATE USER CREDENTIALS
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

  // Validate user input
  if (!name || name.length > 100 || !credentials) {
    return res.status(400).json({
      message: "Check your name, email and password.",
    });
  }

  const { email, password } = credentials;

  // Validate password length
  if ([...password].length < 15) {
    return res.status(400).json({
      message: "Use at least 15 characters.",
    });
  }

  // Hash password using Argon2
  const passwordHash = await hashPassword(password);

  // Store user in database
  await User.create({
    name,
    email,
    passwordHash,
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

  // Validate email and password
  if (!credentials) {
    return res.status(400).json({
      message: "Enter a valid email and password.",
    });
  }

  const { email, password } = credentials;

  // Find user in database
  const user = await User.scope("forLogin").findOne({
    where: { email },
  });

  // Handle unregistered user
  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  // Verify password using Argon2
  const matches = await verifyPassword(
    user.passwordHash,
    password
  );

  // Handle incorrect password
  if (!matches) {
    return res.status(401).json({
      message: "User not authorized",
    });
  }

  // Generate JWT access token
  const token = generateAccessToken(user);

  // Send token and public user details
  return res.status(200).json({
    message: "User login successful",

    token,

    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  });
}

// =========================================
// EXPORT CONTROLLERS
// =========================================

module.exports = {
  signup,
  login,
};