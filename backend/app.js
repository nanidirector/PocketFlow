const express = require("express");

const cors = require("cors");

// =========================================
// DATABASE CONFIGURATION
// =========================================

const db = require("./src/config/database");

// =========================================
// DATABASE MODELS
// =========================================

const User = require("./src/models/User");

const Expense = require("./src/models/Expense");

const Order = require("./src/models/Order");

// =========================================
// IMPORT ROUTES
// =========================================

const authRoutes = require(
  "./src/routes/authRoutes"
);

const expenseRoutes = require(
  "./src/routes/expenseRoutes"
);

const paymentRoutes = require(
  "./src/routes/paymentRoutes"
);
const premiumRoutes = require("./src/routes/premiumRoutes");
// =========================================
// ERROR HANDLING MIDDLEWARE
// =========================================

const errorHandler = require(
  "./src/middleware/errorHandler"
);

// =========================================
// INITIALIZE EXPRESS APPLICATION
// =========================================

const app = express();

const host = "127.0.0.1";

const port = Number(
  process.env.PORT || 3001
);

// Hide Express identification header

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

    credentials: true,

    methods: [

      "GET",

      "POST",

      "DELETE",

      "OPTIONS",

    ],

    allowedHeaders: [

      "Content-Type",

      "Authorization",

      "Accept",

    ],

  })

);

// =========================================
// API REQUEST VALIDATION
// =========================================

app.use("/api", (req, res, next) => {

  // Prevent caching of sensitive API responses

  res.set(
    "Cache-Control",
    "no-store"
  );

  const origin = req.get("Origin");

  // Identify Cashfree webhook requests

  const isWebhook =

    req.method === "POST" &&

    req.path === "/payments/webhook";

  // Validate browser origin

  // Cashfree webhook authentication is
  // handled by signature verification.

  if (
    !isWebhook &&
    origin &&
    !allowedOrigins.includes(origin)
  ) {

    return res.status(403).json({

      message: "Origin not allowed.",

    });

  }

  // Check whether request contains a body

  const hasBody =

    Number(req.get("Content-Length")) > 0 ||

    Boolean(req.get("Transfer-Encoding"));

  // Validate JSON content type

  if (
    req.method === "POST" &&
    hasBody &&
    !req.is("application/json")
  ) {

    return res.status(415).json({

      message: "Send a JSON request body.",

    });

  }

  next();

});

// =========================================
// PAYMENT ROUTES
// =========================================

// IMPORTANT:
// Register payment routes before express.json()
// because Cashfree webhook signature verification
// requires the original request body.

app.use(
  "/api/payments",
  paymentRoutes
);

// =========================================
// JSON BODY PARSER
// =========================================

// Parse JSON for authentication
// and expense-related requests.

app.use(

  express.json({

    limit: "8kb",

  })

);

// =========================================
// AUTHENTICATION ROUTES
// =========================================

// POST /api/auth/signup
// POST /api/auth/login
// GET  /api/auth/me
// POST /api/auth/logout

app.use(
  "/api/auth",
  authRoutes
);

// =========================================
// EXPENSE ROUTES
// =========================================

// GET    /api/expenses
// POST   /api/expenses
// DELETE /api/expenses/:id

app.use(
  "/api/expenses",
  expenseRoutes
);

app.use(
  "/api/premium",
  premiumRoutes
);

// =========================================
// SERVER HEALTH CHECK
// =========================================

// GET /api/health

app.get("/api/health", (req, res) => {

  res.json({

    success: true,

    message: "PocketFlow API is running",

    authentication: "JWT",

  });

});

// =========================================
// HANDLE UNKNOWN API ROUTES
// =========================================

app.use((req, res) => {

  res.status(404).json({

    message: "API route not found.",

  });

});

// =========================================
// GLOBAL ERROR HANDLER
// =========================================

app.use(errorHandler);

// =========================================
// DATABASE CONNECTION AND SERVER STARTUP
// =========================================

async function start() {

  // Authenticate MySQL connection

  await db.authenticate();

  console.log(
    "MySQL connected successfully."
  );

  // =======================================
  // SYNCHRONIZE DATABASE TABLES
  // =======================================

  // Create missing tables without
  // dropping existing user data.

  // Users must be initialized first because
  // expenses and orders reference users.

  await User.sync();

  await Expense.sync();

  await Order.sync();

  console.log(
    "Users, expenses and orders tables are ready."
  );

  // =======================================
  // START EXPRESS SERVER
  // =======================================

  app.listen(port, host, (error) => {

    if (error) {

      console.error(
        "Could not start PocketFlow:",
        error.code
      );

      process.exit(1);

    }

    console.log(
      `PocketFlow API running at http://${host}:${port}`
    );

  });

}

// =========================================
// EXECUTE APPLICATION
// =========================================

if (require.main === module) {

  start().catch((error) => {

    console.error(

      "Startup failed:",

      error.original?.code ||
      error.code ||
      error.name

    );

    process.exit(1);

  });

}

// =========================================
// EXPORT EXPRESS APPLICATION
// =========================================

module.exports = app;