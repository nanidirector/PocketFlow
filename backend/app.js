const express = require("express");
const cors = require("cors");
const argon2 = require("argon2");
const { isEmail } = require("validator");
const { rateLimit } = require("express-rate-limit");

const {
  Sequelize,
  DataTypes,
  UniqueConstraintError,
} = require("sequelize");

const app = express();

// Database credentials

const {
  DB_USER,
  DB_PASSWORD,
  DB_PORT = "3306",
} = process.env;

if (!DB_USER || !DB_PASSWORD) {
  throw new Error(
    "Set DB_USER and DB_PASSWORD in PowerShell first."
  );
}

// Database connection

const db = new Sequelize(
  "pocketflow",
  DB_USER,
  DB_PASSWORD,
  {
    dialect: "mysql",
    host: "127.0.0.1",
    port: Number(DB_PORT),

    // Local MySQL development only
    dialectOptions: {
      allowPublicKeyRetrieval: true,
    },

    logging: false,
  }
);

// User model

const User = db.define(
  "User",
  {
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },

    email: {
      type: DataTypes.STRING(254),
      allowNull: false,
      unique: true,
    },

    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    tableName: "users",
  }
);

// Middleware

app.use(
  cors({
    origin: [
      "http://localhost:5174",
      "http://127.0.0.1:5174",
    ],
  })
);

app.use(express.json({ limit: "8kb" }));

// API rate limiting

const signupLimit = rateLimit({
  windowMs: 60_000,
  limit: 15,

  message: {
    message: "Too many attempts. Try again in a minute.",
  },
});

// Signup API

app.post(
  "/api/auth/signup",
  signupLimit,
  async (req, res) => {
    const body = req.body ?? {};

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password = body.password;

    // Name validation

    if (!name || name.length > 100) {
      return res.status(400).json({
        message: "Enter a name of 1 to 100 characters.",
      });
    }

    // Email validation

    if (email.length > 254 || !isEmail(email)) {
      return res.status(400).json({
        message: "Enter a valid email address.",
      });
    }

    // Password validation

    if (
      typeof password !== "string" ||
      !password.trim() ||
      [...password].length < 8
    ) {
      return res.status(400).json({
        message: "Use at least 8 characters for your password.",
      });
    }

    // Hash the password

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    // Store the user in MySQL

    await User.create({
      name,
      email,
      passwordHash,
    });

    // Successful registration

    res.status(201).json({
      message: "Account created successfully",
    });
  }
);

// Centralised error handling

app.use((error, req, res, next) => {
  // Duplicate email

  if (error instanceof UniqueConstraintError) {
    return res.status(409).json({
      message: "User already exists",
    });
  }

  // Invalid JSON

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON.",
    });
  }

  // Oversized request

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request is too large.",
    });
  }

  // Unexpected server errors

  console.error("Signup failed", error.name);

  res.status(500).json({
    message: "Could not create account. Please try again.",
  });
});

// Database synchronisation and server startup

async function start() {
  await User.sync();

  app.listen(3000, "127.0.0.1", (error) => {
    if (error) throw error;

    console.log(
      "PocketFlow API running at http://127.0.0.1:3000"
    );
  });
}

start().catch((error) => {
  console.error(
    "Startup failed",
    error.original?.code || error.message
  );

  process.exit(1);
});