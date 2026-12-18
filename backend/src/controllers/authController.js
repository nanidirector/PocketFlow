const { isEmail } = require("validator");

const User = require("../models/User");

const {
  hashPassword,
  verifyPassword,
} = require("../services/passwordService");

const {
  createSession,
} = require("../middleware/session");

// Validate email and password
function readCredentials(body) {
  const email =
    typeof body?.email === "string"
      ? body.email.trim().toLowerCase()
      : "";

  const password = body?.password;

  if (email.length > 254 || !isEmail(email)) {
    return null;
  }

  if (typeof password !== "string" || !password.trim()) {
    return null;
  }

  return { email, password };
}

// Signup Controller
async function signup(req, res) {
  const name =
    typeof req.body?.name === "string"
      ? req.body.name.trim()
      : "";

  const credentials = readCredentials(req.body);

  if (!name || name.length > 100 || !credentials) {
    return res.status(400).json({
      message: "Check your name, email and password.",
    });
  }

  const { email, password } = credentials;

  if ([...password].length < 15) {
    return res.status(400).json({
      message: "Use at least 15 characters.",
    });
  }

  const passwordHash = await hashPassword(password);

  await User.create({
    name,
    email,
    passwordHash,
  });

  return res.status(201).json({
    message: "Account created successfully",
  });
}

// Login Controller
async function login(req, res) {
  const credentials = readCredentials(req.body);

  if (!credentials) {
    return res.status(400).json({
      message: "Enter a valid email and password.",
    });
  }

  const { email, password } = credentials;

  // Check whether the user exists
  const user = await User.scope("forLogin").findOne({
    where: { email },
  });

  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  // Verify the password
  const matches = await verifyPassword(
    user.passwordHash,
    password
  );

  if (!matches) {
    return res.status(401).json({
      message: "User not authorized",
    });
  }

  // Create a session after successful verification
  await createSession(req, res, user.id);

  return res.status(200).json({
    message: "User login successful",

    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  });
}

module.exports = {
  signup,
  login,
};