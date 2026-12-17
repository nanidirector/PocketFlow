import { useState } from "react";

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  CircleCheck,
} from "lucide-react";

// Backend login API
const loginUrl = "http://127.0.0.1:3001/api/auth/login";

export default function Login({ onSignup }) {
  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // UI states
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  // Error and user states
  const [error, setError] = useState({});
  const [user, setUser] = useState(null);

  // Handle login submission
  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    const form = event.currentTarget;

    // Display field-specific errors
    function showError(field, message) {
      setError({
        [field]: message,
      });

      form.elements.namedItem(field)?.focus();
    }

    // Email validation
    if (
      !email.trim() ||
      !form.elements.namedItem("email").validity.valid
    ) {
      return showError(
        "email",
        "Enter a valid email address."
      );
    }

    // Password validation
    if (!password.trim()) {
      return showError(
        "password",
        "Enter your password."
      );
    }

    // Create login credentials object
    const credentials = {
      email: email.trim(),
      password: password,
    };

    setVisible(false);
    setError({});
    setLoading(true);

    try {
      // Send POST request to backend
      const response = await fetch(loginUrl, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(credentials),

        signal: AbortSignal.timeout(15000),
      });

      // Convert backend response into JavaScript object
      const data = await response
        .json()
        .catch(() => null);

      // Handle unregistered user
      if (
        response.status === 404 &&
        data?.message === "User not found"
      ) {
        return showError(
          "email",
          "User not found. Sign up below to create an account."
        );
      }

      // Handle incorrect password
      if (response.status === 401) {
        return showError(
          "password",
          "Incorrect password. Please try again."
        );
      }

      // Handle remaining API errors
      if (response.status !== 200 || !data?.user) {
        return showError(
          "form",
          data?.message ||
            "Login failed. Please try again."
        );
      }

      // Successful login
      setUser(data.user);

      // Clear password
      setPassword("");
    } catch (err) {
      // Handle network errors
      showError(
        "form",
        err.name === "TimeoutError"
          ? "Login timed out. Please try again."
          : "Cannot reach the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Successful login screen
  if (user) {
    return (
      <div className="success">
        <CircleCheck aria-hidden="true" />

        <h1 style={{ overflowWrap: "anywhere" }}>
          Welcome back, {user.name}!
        </h1>

        <p role="status">
          Login successful.
        </p>

        <button
          className="primary"
          type="button"
          autoFocus
          onClick={() => setUser(null)}
        >
          Back to login
        </button>
      </div>
    );
  }

  // Login page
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
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError({});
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
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError({});
            }}
            aria-invalid={Boolean(error.password)}
            aria-describedby="password-help"
            readOnly={loading}
            required
          />

          {/* Password visibility toggle */}

          <button
            className="toggle"
            type="button"
            disabled={loading}
            aria-label={
              visible
                ? "Hide password"
                : "Show password"
            }
            onClick={() =>
              setVisible((previous) => !previous)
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
          className="help error"
          id="password-help"
          aria-live="polite"
        >
          {error.password}
        </p>

        {/* Login button */}

        <button
          className="primary"
          type="submit"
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
          <p
            className="help error"
            role="alert"
          >
            {error.form}
          </p>
        )}
      </form>

      {/* Navigation to signup page */}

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