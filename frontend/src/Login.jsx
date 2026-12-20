import { useState } from "react";

import axios from "axios";

import {
  Mail,
  LockKeyhole,
  ArrowRight,
  MailCheck
} from "lucide-react";

import Field from "./Field.jsx";

import {
  api,
  saveToken
} from "./api.js";

export default function Login({
  onLogin,
  onSignup
}) {
  const [mode, setMode] = useState("login");

  const [email, setEmail] = useState("");

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const forgot = mode === "forgot";

  function switchMode(next) {
    setError("");
    setMode(next);
  }

  async function submit(event) {
    event.preventDefault();

    if (busy) {
      return;
    }

    const data = new FormData(
      event.currentTarget
    );

    const address = data.get("email").trim();

    setError("");

    setBusy(true);

    try {
      if (forgot) {
        const response = await axios.post(
          "/password/forgotpassword",
          {
            email: address
          },
          {
            timeout: 15000
          }
        );

        if (!response.data?.message) {
          throw new Error(
            "Check the password reset service."
          );
        }

        setMode("sent");

        return;
      }

      const result = await api(
        "/auth/login",
        {
          method: "POST",

          body: {
            email: address,
            password: data.get("password")
          }
        }
      );

      if (
        !result.token ||
        !result.user?.id
      ) {
        throw new Error(
          "Invalid login response."
        );
      }

      saveToken(result.token);

      onLogin(result.user);
    } catch (err) {
      const status =
        err.status ??
        err.response?.status;

      setError(
        !forgot &&
        [401, 404].includes(status)
          ? "Check your email and password."
          : err.response?.data?.message ||
            err.message
      );
    } finally {
      setBusy(false);
    }
  }

  if (mode === "sent") {
    return (
      <div className="success">
        <MailCheck />

        <h1>Check your inbox</h1>

        <p role="status">
          If your email is registered, use the
          newest reset link within 15 minutes.
        </p>

        <button
          className="primary"
          autoFocus
          onClick={() => switchMode("login")}
        >
          Back to log in
        </button>
      </div>
    );
  }

  return (
    <div className="wf-auth">
      <h1>
        {forgot
          ? "Forgot password?"
          : "Welcome back"}
      </h1>

      <p className="intro">
        {forgot
          ? "Enter your account email to receive a reset link."
          : "Log in to see where your money went."}
      </p>

      <form
        method="post"
        onSubmit={submit}
        onInput={() => setError("")}
        aria-busy={busy}
      >
        <fieldset disabled={busy}>
          <Field
            icon={Mail}
            label="Email address"
            name="email"
            type="email"
            autoComplete={
              forgot ? "email" : "username"
            }
            maxLength={254}
            value={email}
            onChange={event =>
              setEmail(event.target.value)
            }
            placeholder="you@example.com"
          />

          {!forgot && (
            <Field
              icon={LockKeyhole}
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
            />
          )}

          {error && (
            <p
              className="wf-error"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="primary"
          >
            {busy
              ? "Please wait…"
              : forgot
                ? "Send reset link"
                : "Log in"}

            <ArrowRight size={18} />
          </button>
        </fieldset>
      </form>

      <button
        className="wf-forgot"
        type="button"
        disabled={busy}
        onClick={() =>
          switchMode(
            forgot ? "login" : "forgot"
          )
        }
      >
        {forgot
          ? "Back to log in"
          : "Forgot password?"}
      </button>

      {!forgot && (
        <p className="note">
          New to PocketFlow?

          <button
            type="button"
            disabled={busy}
            onClick={onSignup}
          >
            Create account
          </button>
        </p>
      )}
    </div>
  );
}