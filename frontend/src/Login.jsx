import { useState } from "react";

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

import { api } from "./api.js";

export default function Login({ onSignup, onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState({});
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    const form = event.currentTarget;

    // Display validation errors
    function showError(field, message) {
      setError({ [field]: message });

      form.elements.namedItem(field)?.focus();
    }

    // Validate email
    if (
      !email.trim() ||
      !form.elements.namedItem("email").validity.valid
    ) {
      return showError(
        "email",
        "Enter a valid email address."
      );
    }

    // Validate password
    if (!password.trim()) {
      return showError(
        "password",
        "Enter your password."
      );
    }

    setLoading(true);
    setVisible(false);
    setError({});
    setSuccess(false);

    try {
      // Send login request
      const data = await api("/auth/login", {
        method: "POST",

        body: {
          email: email.trim(),
          password,
        },
      });

      // Verify backend response
      if (!data?.user) {
        throw new Error(
          "Login failed. Please try again."
        );
      }

      // Clear sensitive input
      setPassword("");

      setSuccess(true);

      // Pass authenticated user to App.jsx
      onLogin?.(data.user);

    } catch (err) {
      if (err.status === 404) {
        return showError(
          "email",
          "User not found. Please create an account."
        );
      }

      if (err.status === 401) {
        return showError(
          "password",
          "Incorrect password. Please try again."
        );
      }

      if (err.status === 429) {
        return showError(
          "form",
          "Too many attempts. Please try again later."
        );
      }

      showError(
        "form",
        err.message || "Something went wrong."
      );

    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1>Welcome back</h1>

      <p className="intro">
        Log in to your PocketFlow account.
      </p>

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        aria-busy={loading}
      >
        {/* Email Address */}

        <label htmlFor="email">
          Email address
        </label>

        <div
          className={
            error.email
              ? "control invalid"
              : "control"
          }
        >
          <Mail
            size={20}
            aria-hidden="true"
          />

          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError({});
              setSuccess(false);
            }}
            aria-invalid={Boolean(error.email)}
            aria-describedby="email-help"
            readOnly={loading}
            required
          />
        </div>

        <p
          className="help error"
          id="email-help"
          aria-live="polite"
        >
          {error.email}
        </p>

        {/* Password */}

        <label htmlFor="password">
          Password
        </label>

        <div
          className={
            error.password
              ? "control invalid"
              : "control"
          }
        >
          <LockKeyhole
            size={20}
            aria-hidden="true"
          />

          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setError({});
              setSuccess(false);
            }}
            aria-invalid={Boolean(error.password)}
            aria-describedby="password-help"
            readOnly={loading}
            required
          />

          <button
            className="toggle"
            type="button"
            disabled={loading}
            aria-label={
              visible
                ? "Hide password"
                : "Show password"
            }
            onClick={() => {
              setVisible((previous) => !previous);
            }}
          >
            {visible ? (
              <EyeOff size={20} />
            ) : (
              <Eye size={20} />
            )}
          </button>
        </div>

        <p
          className="help error"
          id="password-help"
          aria-live="polite"
        >
          {error.password}
        </p>

        {/* Login Button */}

        <button
          className="primary"
          type="submit"
          disabled={loading}
        >
          {loading ? "Logging in..." : "Log in"}

          {!loading && (
            <ArrowRight
              size={20}
              aria-hidden="true"
            />
          )}
        </button>

        {/* Server Error */}

        {error.form && (
          <p
            className="help error"
            role="alert"
          >
            {error.form}
          </p>
        )}

        {/* Success Message */}

        {success && (
          <p
            role="status"
            style={{
              color: "var(--green)",
              marginTop: "16px",
              textAlign: "center",
              fontWeight: 700,
            }}
          >
            Login successful!
          </p>
        )}
      </form>

      {/* Signup Navigation */}

      <p className="note">
        New to PocketFlow?{" "}

        <button
          type="button"
          onClick={onSignup}
          disabled={loading}
          style={{
            color: "var(--purple)",
            fontWeight: 800,
          }}
        >
          Sign up
        </button>
      </p>
    </>
  );
}