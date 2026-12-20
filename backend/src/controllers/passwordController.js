const {
  randomBytes,
  createHash,
} = require("node:crypto");

const { Op } = require("sequelize");
const { isUUID } = require("validator");

const db = require("../config/database");

const User = require("../models/User");

const Reset = require(
  "../models/ForgotPasswordRequest"
);

const {
  hashPassword,
} = require("../services/passwordService");

const {
  sendEmail,
  sendResetEmail,
} = require("../services/brevoService");

const invalid =
  "This link is invalid or expired. Request a new one.";

function digest(token) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function active(id) {
  return {
    id,
    isActive: true,
    expiresAt: {
      [Op.gt]: new Date(),
    },
  };
}

async function forgotPassword(req, res) {
  const email = req.recoveryEmail.toLowerCase();

  const { v4 } = await import("uuid");

  const id = v4();

  const token = randomBytes(32).toString("hex");

  const recipient = await db.transaction(
    async (t) => {
      const user = await User.findOne({
        where: {
          email,
        },

        attributes: [
          "id",
          "email",
        ],

        transaction: t,

        lock: t.LOCK.UPDATE,
      });

      if (!user) {
        return null;
      }

      await Reset.update(
        {
          isActive: false,
        },
        {
          where: {
            userId: user.id,
            isActive: true,
          },

          transaction: t,
        }
      );

      await Reset.create(
        {
          id,

          userId: user.id,

          tokenHash: digest(token),

          expiresAt: new Date(
            Date.now() + 15 * 60 * 1000
          ),
        },
        {
          transaction: t,
        }
      );

      return user.email;
    }
  );

  res.status(202).json({
    message:
      "If the account exists, a reset link will be sent.",
  });

  if (!recipient) {
    return;
  }

  try {
    await sendResetEmail(
      recipient,
      id,
      token
    );
  } catch (err) {
    console.error(
      "Reset email failed",
      err.status || err.name
    );

    await db.transaction((t) =>
      Reset.update(
        {
          isActive: false,
        },
        {
          where: {
            id,
          },

          transaction: t,
        }
      )
    );
  }
}

async function openReset(req, res) {
  const { id } = req.params;

  res.set("Cache-Control", "no-store");

  res.set(
    "Referrer-Policy",
    "no-referrer"
  );

  const row =
    isUUID(id, "4") &&
    await Reset.findOne({
      where: active(id),

      attributes: ["id"],
    });

  if (!row) {
    return res
      .status(410)
      .type("text")
      .send(invalid);
  }

  const target = new URL(
    "/reset-password",
    process.env.FRONTEND_URL
  );

  target.searchParams.set(
    "requestId",
    row.id
  );

  return res.redirect(
    303,
    target.href
  );
}

async function resetPassword(req, res) {
  const {
    requestId,
    token,
    password,
  } = req.body || {};

  const reject = () =>
    res.status(400).json({
      message: invalid,
    });

  if (
    typeof requestId !== "string" ||
    !isUUID(requestId, "4") ||
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return reject();
  }

  if (
    typeof password !== "string" ||
    !password.trim() ||
    [...password].length < 15
  ) {
    return res.status(400).json({
      message: "Use at least 15 characters.",
    });
  }

  const tokenHash = digest(token);

  const row = await Reset.findOne({
    where: {
      ...active(requestId),
      tokenHash,
    },

    attributes: ["userId"],
  });

  if (!row) {
    return reject();
  }

  const passwordHash =
    await hashPassword(password);

  const email = await db.transaction(
    async (t) => {
      const user = await User.findByPk(
        row.userId,
        {
          attributes: [
            "id",
            "email",
            "sessionVersion",
          ],

          transaction: t,

          lock: t.LOCK.UPDATE,
        }
      );

      if (!user) {
        return null;
      }

      const [count] = await Reset.update(
        {
          isActive: false,
        },
        {
          where: {
            ...active(requestId),

            userId: user.id,

            tokenHash,
          },

          transaction: t,
        }
      );

      if (count !== 1) {
        return null;
      }

      await user.update(
        {
          passwordHash,

          sessionVersion:
            user.sessionVersion + 1,
        },
        {
          transaction: t,
        }
      );

      return user.email;
    }
  );

  if (!email) {
    return reject();
  }

  res.json({
    message:
      "Password updated. Log in with your new password.",
  });

  try {
    await sendEmail(
      email,

      "Your PocketFlow password changed",

      "Your password was reset. If this wasn't you, secure your email and recover your account immediately."
    );
  } catch (err) {
    console.error(
      "Confirmation email failed",
      err.status || err.name
    );
  }
}

module.exports = {
  forgotPassword,
  openReset,
  resetPassword,
};