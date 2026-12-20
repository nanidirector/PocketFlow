const { isEmail } = require("validator");

async function sendEmail(
  to,
  subject,
  textContent,
  htmlContent
) {
  const key = process.env.BREVO_API_KEY?.trim();

  const sender =
    process.env.BREVO_SENDER_EMAIL?.trim();

  if (!key || !sender || !isEmail(sender)) {
    throw new Error(
      "Check Brevo credentials"
    );
  }

  const response = await fetch(
    "https://api.brevo.com/v3/smtp/email",
    {
      method: "POST",

      headers: {
        "api-key": key,
        "Content-Type": "application/json",
        Accept: "application/json",
      },

      body: JSON.stringify({
        sender: {
          name: "PocketFlow",
          email: sender,
        },

        to: [
          {
            email: to,
          },
        ],

        subject,
        textContent,
        htmlContent,
      }),

      signal: AbortSignal.timeout(8000),
    }
  );

  const data = await response
    .json()
    .catch(() => null);

  if (
    response.status !== 201 ||
    !data?.messageId
  ) {
    throw Object.assign(
      new Error("Brevo rejected email"),
      {
        status: response.status,
      }
    );
  }

  return data.messageId;
}

async function sendResetEmail(to, id, token) {
  const base = new URL(
    process.env.FRONTEND_URL
  );

  const local = [
    "localhost",
    "127.0.0.1",
  ].includes(base.hostname);

  if (
    base.protocol !== "https:" &&
    !(local && base.protocol === "http:")
  ) {
    throw new Error(
      "Check FRONTEND_URL"
    );
  }

const link =
  base.origin +
  "/password/resetpassword/" +
  id +
  "#" +
  token;

  const html = `
    <div style="
      background:#f5f3ff;
      padding:28px 12px;
      font-family:Arial,sans-serif;
      color:#211d40;
    ">

      <div style="
        max-width:480px;
        margin:auto;
        background:#ffffff;
        border-radius:20px;
        padding:28px;
      ">

        <strong style="
          color:#5943d6;
          font-size:22px;
          font-weight:800;
        ">
          PocketFlow
        </strong>

        <h1 style="
          font-size:25px;
          margin:28px 0 12px;
          color:#211d40;
        ">
          Reset your password
        </h1>

        <p style="
          line-height:1.6;
          color:#57546b;
          font-size:16px;
        ">
          We received a request to reset your
          PocketFlow password.
          This link works once and expires in
          <strong>15 minutes.</strong>
        </p>

        <p style="margin:26px 0;">

          <a
            href="${link}"
            style="
              display:inline-block;
              background:#5943d6;
              color:#ffffff;
              padding:15px 26px;
              border-radius:12px;
              text-decoration:none;
              font-weight:bold;
              font-size:16px;
            "
          >
            Reset password
          </a>

        </p>

        <p style="
          font-size:13px;
          color:#57546b;
        ">
          If the button doesn't work, copy this link:
        </p>

        <p style="
          font-size:13px;
          word-break:break-all;
          color:#5943d6;
        ">
          ${link}
        </p>

        <hr style="
          border:0;
          border-top:1px solid #e8e3f6;
          margin:22px 0;
        ">

        <p style="
          font-size:13px;
          color:#67637b;
          line-height:1.6;
        ">
          If you didn't request this, ignore this
          email. Your password hasn't changed.
        </p>

        <p style="
          font-size:12px;
          color:#827b98;
          margin-top:24px;
        ">
          PocketFlow • Personal Expense Tracker
        </p>

      </div>

    </div>
  `;

  return sendEmail(
    to,
    "Reset your PocketFlow password",
    "Reset your password within 15 minutes:\n" +
      link +
      "\n\nIf you didn't request this, ignore this email.",
    html
  );
}

module.exports = {
  sendEmail,
  sendResetEmail,
};