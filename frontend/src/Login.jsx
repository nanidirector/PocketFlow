import { useState } from "react";

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

import { api, saveToken, getToken } from "./api.js";

export default function Login({ onSignup, onLogin }) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState({});

  // Handle login form submission
  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    const form = event.currentTarget;

    const emailInput = form.elements.namedItem("email");
    const passwordInput = form.elements.namedItem("password");

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    // Display validation errors
    function showError(field, message) {
      setError({ [field]: message });

      form.elements.namedItem(field)?.focus();
    }

    // Validate email
    if (!email || !emailInput.validity.valid) {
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

    try {
      // Send login request to backend
      const data = await api("/auth/login", {
        method: "POST",

        body: {
          email,
          password,
        },
      });

      // Validate backend response
      if (!data?.user || !data?.token) {
        return showError(
          "form",
          "Login response is missing the user or JWT."
        );
      }

      // Save JWT before opening dashboard
      saveToken(data.token);

      // Confirm JWT was stored successfully
      if (getToken() !== data.token) {
        return showError(
          "form",
          "Could not save your login. Check browser storage."
        );
      }

      // Clear form
      form.reset();

      // Open expense dashboard
      onLogin(data.user);

    } catch (err) {

      // Incorrect password
      if (err.status === 401) {
        return showError(
          "password",
          "Incorrect password. Please try again."
        );
      }

      // User does not exist
      if (
        err.status === 404 &&
        err.message === "User not found"
      ) {
        return showError(
          "email",
          "User not found. Sign up below."
        );
      }

      // Too many login attempts
      if (err.status === 429) {
        return showError(
          "form",
          "Too many attempts. Please try again later."
        );
      }

      // Other errors
      showError(
        "form",
        err.message || "Login failed. Please try again."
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
        onChange={() => setError({})}
        aria-busy={loading}
      >

        {/* Email field */}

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
            aria-invalid={Boolean(error.email)}
            aria-describedby="email-help"
            readOnly={loading}
            required
          />
        </div>

        <p
          id="email-help"
          className="help error"
          aria-live="polite"
        >
          {error.email}
        </p>

        {/* Password field */}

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
            aria-invalid={Boolean(error.password)}
            aria-describedby="password-help"
            readOnly={loading}
            required
          />

          <button
            type="button"
            className="toggle"
            disabled={loading}
            aria-label={
              visible
                ? "Hide password"
                : "Show password"
            }
            onClick={() =>
              setVisible((value) => !value)
            }
          >
            {visible ? (
              <EyeOff size={20} />
            ) : (
              <Eye size={20} />
            )}
          </button>
        </div>

        <p
          id="password-help"
          className="help error"
          aria-live="polite"
        >
          {error.password}
        </p>

        {/* Login button */}

        <button
          type="submit"
          className="primary"
          disabled={loading}
        >
          {loading ? "Logging in…" : "Log in"}

          {!loading && (
            <ArrowRight
              size={20}
              aria-hidden="true"
            />
          )}
        </button>

        {/* Server errors */}

        {error.form && (
          <p className="help error" role="alert">
            {error.form}
          </p>
        )}

      </form>

      {/* Signup navigation */}

      <p className="note">
        New to PocketFlow?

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