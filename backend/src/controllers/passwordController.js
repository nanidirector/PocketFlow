const {
  randomBytes,
  createHash,
} = require("node:crypto");

const { Op } = require("sequelize");

const db = require("../config/database");

const User = require("../models/User");

const {
  hashPassword,
} = require("../services/passwordService");

const {
  sendEmail,
  sendResetEmail,
} = require("../services/brevoService");

function digest(token) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

async function forgotPassword(req, res) {
  const email =
    req.recoveryEmail.toLowerCase();

  res.status(202).json({
    message:
      "If the account exists, a reset link will be sent.",
  });

  try {
    const token = randomBytes(32)
      .toString("hex");

    const resetTokenHash = digest(token);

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

        await user.update(
          {
            resetTokenHash,

            resetExpiresAt: new Date(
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

    if (!recipient) return;

    try {
      await sendResetEmail(
        recipient,
        token
      );

    } catch (err) {
      await db.transaction((t) =>
        User.update(
          {
            resetTokenHash: null,
            resetExpiresAt: null,
          },
          {
            where: {
              resetTokenHash,
            },

            transaction: t,
          }
        )
      );

      throw err;
    }

  } catch (err) {
    console.error(
      "Reset request failed:",
      err.status ||
        err.original?.code ||
        err.name
    );
  }
}

async function resetPassword(req, res) {
  const {
    token,
    password,
  } = req.body || {};

  const invalid = () =>
    res.status(400).json({
      message:
        "This link is invalid or expired. Request a new one.",
    });

  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return invalid();
  }

  if (
    typeof password !== "string" ||
    !password.trim() ||
    [...password].length < 15
  ) {
    return res.status(400).json({
      message:
        "Use at least 15 characters.",
    });
  }

  const resetTokenHash = digest(token);

  const user = await User.findOne({
    attributes: [
      "id",
      "email",
    ],

    where: {
      resetTokenHash,

      resetExpiresAt: {
        [Op.gt]: new Date(),
      },
    },
  });

  if (!user) {
    return invalid();
  }

  const passwordHash =
    await hashPassword(password);

  const changed = await db.transaction(
    async (t) => {
      const row = await User.findByPk(
        user.id,
        {
          attributes: [
            "id",
            "email",
            "resetTokenHash",
            "resetExpiresAt",
            "sessionVersion",
          ],

          transaction: t,

          lock: t.LOCK.UPDATE,
        }
      );

      if (
        !row ||
        row.email !== user.email ||
        row.resetTokenHash !== resetTokenHash ||
        !row.resetExpiresAt ||
        row.resetExpiresAt.getTime() <= Date.now()
      ) {
        return false;
      }

      await row.update(
        {
          passwordHash,

          resetTokenHash: null,

          resetExpiresAt: null,

          sessionVersion:
            row.sessionVersion + 1,
        },
        {
          transaction: t,
        }
      );

      return true;
    }
  );

  if (!changed) {
    return invalid();
  }

  res.status(200).json({
    message:
      "Password updated. Log in with your new password.",
  });

  try {
    await sendEmail(
      user.email,

      "Your PocketFlow password changed",

      [
        "Hello,",
        "",
        "Your PocketFlow password was successfully reset.",
        "",
        "If this wasn't you, secure your email and recover your account immediately.",
        "",
        "PocketFlow",
      ].join("\n")
    );

  } catch {
    console.error(
      "Password changed, but the notification email failed."
    );
  }
}

module.exports = {
  forgotPassword,
  resetPassword,
};