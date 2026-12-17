const express = require("express");
const cors = require("cors");
const User = require("./src/models/User");
const authRoutes = require("./src/routes/authRoutes");
const errorHandler = require("./src/middleware/errorHandler");

const app = express();
const port = Number(process.env.PORT || 3001);

app.disable("x-powered-by");
app.use(cors({
  origin: ["http://localhost:5174", "http://127.0.0.1:5174"],
}));

app.use("/api/auth", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.use(express.json({ limit: "8kb" }));
app.use("/api/auth", authRoutes);
app.use(errorHandler);

async function start() {
  // Create a missing table without dropping or replacing existing accounts.
  await User.sync();

  app.listen(port, "127.0.0.1", (error) => {
    if (error) {
      console.error("Could not start API", error.code);
      process.exit(1);
    }
    console.log("PocketFlow API running at http://127.0.0.1:" + port);
  });
}

start().catch((error) => {
  console.error("Startup failed", error.original?.code || error.name);
  process.exit(1);
});