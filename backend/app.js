const express = require("express");

const cors = require("cors");



const db = require("./src/config/database");



const User = require("./src/models/User");

const Expense = require("./src/models/Expense");

const Order = require("./src/models/Order");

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


const errorHandler = require(
  "./src/middleware/errorHandler"
);

const aiRoutes = require("./src/routes/aiRoutes");

const passwordRoutes = require("./src/routes/passwordRoutes");

const ForgotPasswordRequest = require(
  "./src/models/ForgotPasswordRequest"
);

const app = express();

const host = process.env.RENDER === "true"
  ? "0.0.0.0"
  : "127.0.0.1";
const port = Number(
  process.env.PORT || 3001
);

// Hide Express identification header

app.disable("x-powered-by");


const allowedOrigins = [
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "https://pocket-flow-theta.vercel.app"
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



// POST /api/auth/signup
// POST /api/auth/login
// GET  /api/auth/me
// POST /api/auth/logout

app.use(
  "/api/auth",
  authRoutes
);



// GET    /api/expenses
// POST   /api/expenses
// DELETE /api/expenses/:id

app.use(
  "/api/expenses",
  expenseRoutes
);

app.use(
  "/api/reports",
  require("./src/routes/reportRoutes")
);
app.use(
  "/api/premium",
  premiumRoutes
);

app.use(
  "/api/ai",
  aiRoutes
);

app.use("/api/ai", aiRoutes);

app.use("/password",  require("./src/routes/passwordRoutes"));

// GET /api/health

app.get("/api/health", (req, res) => {

  res.json({

    success: true,

    message: "PocketFlow API is running",

    authentication: "JWT",

  });

});

// HANDLE UNKNOWN API ROUTES

app.use((req, res) => {

  res.status(404).json({

    message: "API route not found.",

  });

});

app.use(errorHandler);


async function start() {

  // Authenticate MySQL connection

  await db.authenticate();

  console.log(
    "MySQL connected successfully."
  );



  // Create missing tables without
  // dropping existing user data.

  // Users must be initialized first because
  // expenses and orders reference users.

  await User.sync();

  await ForgotPasswordRequest.sync();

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
