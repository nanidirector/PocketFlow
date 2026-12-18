const express = require("express");
const cors = require("cors");

// Database configuration
const db = require("./src/config/database");

// Database models
const User = require("./src/models/User");
const Expense = require("./src/models/Expense");

// Application routes
const authRoutes = require("./src/routes/authRoutes");
const expenseRoutes = require("./src/routes/expenseRoutes");

// Centralized error handler
const errorHandler = require("./src/middleware/errorHandler");

// =========================================
// APPLICATION CONFIGURATION
// =========================================

const app = express();

const PORT = Number(process.env.PORT || 3001);

app.disable("x-powered-by");

// =========================================
// CORS CONFIGURATION
// =========================================

const allowedOrigins = [
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

app.use(
  cors({
    origin: allowedOrigins,

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Accept",
      "X-PocketFlow-User",
    ],
  })
);

// =========================================
// REQUEST PROTECTION
// =========================================

app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");

  const origin = req.get("Origin");

  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({
      message: "Origin not allowed.",
    });
  }

  if (
    req.method === "POST" &&
    req.path !== "/auth/logout" &&
    !req.is("application/json")
  ) {
    return res.status(415).json({
      message: "Send a JSON request body.",
    });
  }

  next();
});

// =========================================
// BODY PARSER
// =========================================

app.use(express.json({ limit: "8kb" }));

// =========================================
// HEALTH CHECK
// =========================================

app.get("/api/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "PocketFlow API is running",
    authentication: "JWT",
  });
});

// =========================================
// APPLICATION ROUTES
// =========================================

app.use("/api/auth", authRoutes);

app.use("/api/expenses", expenseRoutes);

// =========================================
// UNKNOWN ROUTES
// =========================================

app.use((req, res) => {
  return res.status(404).json({
    message: "Route not found.",
  });
});

// =========================================
// GLOBAL ERROR HANDLER
// =========================================

app.use(errorHandler);

// =========================================
// DATABASE AND SERVER STARTUP
// =========================================

async function startServer() {
  // Verify database connection
  await db.authenticate();

  console.log("MySQL connected successfully");

  // Synchronize database tables
  await User.sync();

  await Expense.sync();

  console.log(
    "Database tables synchronized successfully"
  );

  // Start Express server
  app.listen(PORT, "127.0.0.1", (error) => {
    if (error) {
      console.error(
        "Server startup failed:",
        error.code
      );

      process.exit(1);
    }

    console.log(
      `PocketFlow API running at http://127.0.0.1:${PORT}`
    );

    console.log("JWT authentication enabled");
  });
}

// Handle startup errors
startServer().catch((error) => {
  console.error(
    "Application startup failed:",
    error.original?.code || error.name
  );

  process.exit(1);
});