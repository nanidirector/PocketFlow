const express = require("express");
const cors = require("cors");

// Database configuration
const db = require("./src/config/database");

// Models
const User = require("./src/models/User");
const Session = require("./src/models/Session");
const Expense = require("./src/models/Expense");

// Routes
const authRoutes = require("./src/routes/authRoutes");
const expenseRoutes = require("./src/routes/expenseRoutes");

// Middleware
const errorHandler = require("./src/middleware/errorHandler");

const app = express();

const PORT = Number(process.env.PORT || 3001);

// Disable Express identification header
app.disable("x-powered-by");

// Allowed frontend origins
const allowedOrigins = [
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

// CORS configuration
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// API request protection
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

// Parse incoming JSON data
app.use(express.json({ limit: "8kb" }));

// Authentication routes
app.use("/api/auth", authRoutes);

// Expense routes
app.use("/api/expenses", expenseRoutes);

// Handle unknown routes
app.use((req, res) => {
  return res.status(404).json({
    message: "Route not found.",
  });
});

// Centralized error handling
app.use(errorHandler);

// Start application
async function startServer() {
  // Verify database connection
  await db.authenticate();

  console.log("MySQL connected successfully");

  // Create missing database tables
  await User.sync();
  await Session.sync();
  await Expense.sync();

  console.log("Database tables synchronized successfully");

  // Start Express server
  app.listen(PORT, "127.0.0.1", (error) => {
    if (error) {
      console.error("Server startup failed:", error.code);
      process.exit(1);
    }

    console.log(
      `PocketFlow API running at http://127.0.0.1:${PORT}`
    );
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