import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";

import {
  api,
  saveToken,
} from "./api.js";

// ==========================================
// LOGIN COMPONENT
// ==========================================

export default function Login({
  onSignup,
  onLogin,
}) {

  // Password visibility

  const [visible, setVisible] = useState(false);

  // API loading state

  const [loading, setLoading] = useState(false);

  // Caps Lock detection

  const [caps, setCaps] = useState(false);

  // Validation and server errors

  const [errors, setErrors] = useState({});

  // Prevent duplicate login requests

  const pending = useRef(null);

  // ==========================================
  // CLEANUP
  // ==========================================

  useEffect(() => {
    return () => {
      pending.current?.abort();
    };
  }, []);

  // ==========================================
  // CAPS LOCK DETECTION
  // ==========================================

  function checkCaps(event) {
    setCaps(
      event.getModifierState("CapsLock")
    );
  }

  // ==========================================
  // LOGIN SUBMISSION
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    // Prevent multiple submissions.

    if (pending.current) return;

    const form = event.currentTarget;

    const emailField =
      form.elements.namedItem("email");

    const passwordField =
      form.elements.namedItem("password");

    const email = emailField.value.trim();

    const password = passwordField.value;

    // ==========================================
    // EMAIL VALIDATION
    // ==========================================

    if (
      !email ||
      !emailField.validity.valid
    ) {
      setErrors({
        email: "Enter a valid email address.",
      });

      emailField.focus();

      return;
    }

    // ==========================================
    // PASSWORD VALIDATION
    // ==========================================

    if (!password) {
      setErrors({
        password: "Enter your password.",
      });

      passwordField.focus();

      return;
    }

    // ==========================================
    // PREPARE API REQUEST
    // ==========================================

    const controller = new AbortController();

    pending.current = controller;

    const { signal } = controller;

    setLoading(true);

    setVisible(false);

    setErrors({});

    try {
      // ==========================================
      // CALL LOGIN BACKEND API
      // ==========================================

      const data = await api(
        "/auth/login",
        {
          method: "POST",

          body: {
            email,
            password,
          },

          signal,
        }
      );

      if (signal.aborted) return;

      // ==========================================
      // VALIDATE BACKEND RESPONSE
      // ==========================================

      if (
        !data?.user?.id ||
        typeof data.token !== "string" ||
        !data.token.trim()
      ) {
        throw new Error(
          "Login response is missing the account or token."
        );
      }

      // ==========================================
      // SAVE JWT
      // ==========================================

      saveToken(data.token);

      // Clear the password after successful login.

      passwordField.value = "";

      // Redirect using App.jsx.

      onLogin(data.user);

    } catch (err) {
      if (signal.aborted) return;

      // ==========================================
      // USER NOT FOUND
      // ==========================================

      if (err.status === 404) {
        setErrors({
          email:
            "User not found. Check your email or sign up below.",
        });

        emailField.focus();
      }

      // ==========================================
      // INCORRECT PASSWORD
      // ==========================================

      else if (err.status === 401) {
        setErrors({
          password:
            "Incorrect password. Please try again.",
        });

        passwordField.focus();

        passwordField.select();
      }

      // ==========================================
      // TOO MANY LOGIN REQUESTS
      // ==========================================

      else if (err.status === 429) {
        setErrors({
          form:
            "Too many attempts. Please wait before trying again.",
        });
      }

      // ==========================================
      // OTHER SERVER ERRORS
      // ==========================================

      else {
        setErrors({
          form:
            err.message ||
            "Login failed. Please try again.",
        });
      }

    } finally {
      pending.current = null;

      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }

  // ==========================================
  // LOGIN USER INTERFACE
  // ==========================================

  return (
    <>

      {/* PAGE HEADING */}

      <h1>
        Welcome back
      </h1>

      <p className="intro">
        Log in to your PocketFlow account.
      </p>

      {/* LOGIN FORM */}

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        aria-busy={loading}
      >

        {/* EMAIL FIELD */}

        <label htmlFor="email">
          Email address
        </label>

        <div
          className={
            errors.email
              ? "control invalid"
              : "control"
          }
        >

          <Mail
            size={19}
            aria-hidden="true"
          />

          <input
            id="email"

            name="email"

            type="email"

            autoComplete="username"

            placeholder="you@example.com"

            autoCapitalize="none"

            spellCheck={false}

            aria-invalid={
              Boolean(errors.email)
            }

            aria-describedby="email-help"

            onChange={() => setErrors({})}

            readOnly={loading}

            required
          />

        </div>

        {/* EMAIL ERROR */}

        <p
          id="email-help"
          className="help error"
          aria-live="polite"
        >
          {errors.email}
        </p>

        {/* PASSWORD FIELD */}

        <label htmlFor="password">
          Password
        </label>

        <div
          className={
            errors.password
              ? "control invalid"
              : "control"
          }
        >

          <LockKeyhole
            size={19}
            aria-hidden="true"
          />

          <input
            id="password"

            name="password"

            type={
              visible
                ? "text"
                : "password"
            }

            autoComplete="current-password"

            placeholder="Enter your password"

            onKeyDown={checkCaps}

            onKeyUp={checkCaps}

            onBlur={() => setCaps(false)}

            aria-invalid={
              Boolean(errors.password)
            }

            aria-describedby="password-help"

            onChange={() => setErrors({})}

            readOnly={loading}

            required
          />

          {/* SHOW AND HIDE PASSWORD */}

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
              setVisible(previous => !previous)
            }
          >

            {visible ? (

              <EyeOff
                size={19}
                aria-hidden="true"
              />

            ) : (

              <Eye
                size={19}
                aria-hidden="true"
              />

            )}

          </button>

        </div>

        {/* PASSWORD ERROR */}

        <p
          className="help error"
          id="password-help"
          aria-live="polite"
        >

          {errors.password}

          {caps && (
            <strong>
              {" "}Caps Lock is on.
            </strong>
          )}

        </p>

        {/* LOGIN BUTTON */}

        <button
          className="primary"
          type="submit"
          disabled={loading}
        >

          {loading ? (

            <>
              Logging in…

              <LoaderCircle
                className="wait"
                size={19}
                aria-hidden="true"
              />
            </>

          ) : (

            <>
              Log in

              <ArrowRight
                size={19}
                aria-hidden="true"
              />
            </>

          )}

        </button>

        {/* GENERAL ERROR MESSAGE */}

        {errors.form && (
          <p
            className="help error"
            role="alert"
          >
            {errors.form}
          </p>
        )}

      </form>

      {/* SIGNUP NAVIGATION */}

      <p className="note">

        New to PocketFlow?

        <button
          type="button"
          onClick={onSignup}
          disabled={loading}
        >
          Sign up
        </button>

      </p>

    </>
  );
}