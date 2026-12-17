const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { signup, login } = require("../controllers/authController");

const router = express.Router();

function createLimit() {
  return rateLimit({
    windowMs: 60_000,
    limit: 15,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Too many attempts. Try again in a minute." },
  });
}

router.post("/signup", createLimit(), signup);
router.post("/login", createLimit(), login);

module.exports = router;