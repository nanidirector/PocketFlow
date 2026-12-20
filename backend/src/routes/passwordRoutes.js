const router = require("express").Router();

const {
  rateLimit,
} = require("express-rate-limit");

const {
  isEmail,
} = require("validator");

const {
  forgotPassword,
  openReset,
  resetPassword,
} = require("../controllers/passwordController");

const limits = {
  windowMs: 15 * 60 * 1000,

  standardHeaders: "draft-7",

  legacyHeaders: false,

  message: {
    message:
      "Too many requests. Try again later.",
  },
};

const byEmail = rateLimit({
  ...limits,

  limit: 3,

  keyGenerator: (req) =>
    req.recoveryEmail.toLowerCase(),
});

function validateEmail(req, res, next) {
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim()
      : "";

  if (
    email.length > 254 ||
    !isEmail(email)
  ) {
    return res.status(400).json({
      message:
        "Enter a valid email address.",
    });
  }

  req.recoveryEmail = email;

  next();
}

router.post(
  "/forgotpassword",

  rateLimit({
    ...limits,
    limit: 12,
  }),

  validateEmail,

  byEmail,

  forgotPassword
);

router.get(
  "/resetpassword/:id",

  rateLimit({
    ...limits,
    limit: 30,
  }),

  openReset
);

router.post(
  "/resetpassword",

  rateLimit({
    ...limits,
    limit: 12,
  }),

  resetPassword
);

module.exports = router;