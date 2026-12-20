const { isEmail } = require("validator");

const User = require("../models/User");

const {
  hashPassword,
  verifyPassword,
} = require("../services/passwordService");

const {
  generateAccessToken,
} = require("../services/tokenService");

const {
  sendEmail
} = require("../services/brevoService");
// =========================================
// PUBLIC USER INFORMATION
// =========================================

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isPremium:
      user.isPremium === true ||
      user.isPremium === 1,
  };
}

// =========================================
// VALIDATE CREDENTIALS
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
  const body = req.body || {};

  const name =
    typeof body.name === "string"
      ? body.name.trim()
      : "";

  const phone =
    typeof body.phone === "string"
      ? body.phone.trim()
      : "";

  const credentials = readCredentials(body);

  if (
    !credentials ||
    !name ||
    name.length > 100
  ) {
    return res.status(400).json({
      message: "Check your name, email and password."
    });
  }

  if (!/^[0-9]{10}$/.test(phone)) {
    return res.status(400).json({
      message: "Enter a 10-digit mobile number."
    });
  }

  if (body.accepted !== true) {
    return res.status(400).json({
      message: "Accept the terms and privacy policy."
    });
  }

  const {
    email,
    password
  } = credentials;

  if ([...password].length < 8) {
    return res.status(400).json({
      message: "Use at least 8 characters."
    });
  }

  const passwordHash = await hashPassword(
    password
  );

  await User.sequelize.transaction(
    async transaction => {
      await User.create(
        {
          name,
          email,
          phone,
          passwordHash,
          isPremium: false,
          termsAcceptedAt: new Date()
        },
        {
          transaction
        }
      );
    }
  );

  let welcomeQueued = false;

  try {
    const url = new URL(
      "/login",
      process.env.FRONTEND_URL
    );

    if (
      url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(
          url.hostname
        )
      )
    ) {
      throw new Error(
        "Invalid frontend URL"
      );
    }

    const link = url.origin + "/login";

    await sendEmail(
      email,

      "Welcome to PocketFlow",

      "Your account is ready. Log in to record your first expense. " +
        link,

      `
      <div style="
        background:#f5f3ff;
        padding:32px 14px;
        font-family:Arial,sans-serif;
        color:#211b41;
      ">

        <div style="
          max-width:520px;
          margin:auto;
          background:#ffffff;
          border-radius:22px;
          padding:34px;
        ">

          <strong style="
            color:#5943d6;
            font-size:24px;
          ">
            PocketFlow
          </strong>

          <h1 style="
            font-size:28px;
            margin:28px 0 12px;
          ">
            Welcome to PocketFlow!
          </h1>

          <p style="
            color:#625e78;
            font-size:16px;
            line-height:1.7;
          ">
            Your account is ready. You can now
            track your everyday expenses and
            understand where your money goes.
          </p>

          <div style="
            background:#f3efff;
            padding:20px;
            border-radius:15px;
            margin:24px 0;
          ">

            <strong style="
              color:#5943d6;
              font-size:17px;
            ">
              Start with your first expense
            </strong>

            <p style="
              color:#625e78;
              line-height:1.6;
              margin-bottom:0;
            ">
              Enter an amount and a description.
              PocketFlow will automatically
              suggest a category using AI.
            </p>

          </div>

          <a
            href="${link}"
            style="
              display:inline-block;
              padding:15px 25px;
              background:#5943d6;
              color:white;
              border-radius:12px;
              text-decoration:none;
              font-weight:bold;
            "
          >
            Log in to PocketFlow →
          </a>

          <hr style="
            border:0;
            border-top:1px solid #e8e3f6;
            margin:30px 0 20px;
          ">

          <p style="
            color:#78738c;
            font-size:13px;
            line-height:1.6;
          ">
            If you didn’t create this account,
            you can ignore this email.
          </p>

          <p style="
            color:#5943d6;
            font-size:13px;
            font-weight:bold;
          ">
            Small steps. Bigger horizons.
          </p>

        </div>

      </div>
      `
    );

    welcomeQueued = true;
  } catch (err) {
    console.warn(
      "PocketFlow welcome email failed",
      err.status || err.name
    );
  }

  return res.status(201).json({
    message: "Account created successfully",
    welcomeQueued
  });
}

// =========================================
// LOGIN CONTROLLER
// =========================================

async function login(req, res) {
  const credentials = readCredentials(req.body);

  if (!credentials) {
    return res.status(400).json({
      message: "Enter a valid email and password.",
    });
  }

  const { email, password } = credentials;

  // Find registered user

  const user = await User.scope("forLogin").findOne({
    where: { email },
  });

  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  // Verify password

  const matches = await verifyPassword(
    user.passwordHash,
    password
  );

  if (!matches) {
    return res.status(401).json({
      message: "User not authorized",
    });
  }

  // Prepare public user details

  const profile = publicUser(user);

  // Generate JWT

  const token = await generateAccessToken({
  ...profile,
  sessionVersion: user.sessionVersion,
});

  return res.status(200).json({
    message: "User login successful",
    token,
    user: profile,
  });
}

// =========================================
// GET CURRENT USER
// =========================================

function me(req, res) {
  return res.json({
    user: publicUser(req.user),
  });
}

// =========================================
// LOGOUT CONTROLLER
// =========================================

function logout(req, res) {
  // Clear any legacy session cookie

  res.clearCookie("pf_session", {
    path: "/api",
  });

  return res.status(204).end();
}

// =========================================
// EXPORT CONTROLLERS
// =========================================

module.exports = {
  signup,
  login,
  me,
  logout,
};