import {
  useEffect,
  useRef,
  useState,
} from "react";

import axios from "axios";

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  MailCheck,
} from "lucide-react";

import {
  api,
  saveToken,
} from "./api.js";

export default function Login({
  onSignup,
  onLogin,
}) {
  const [mode, setMode] = useState("login");

  const [email, setEmail] = useState("");

  const [visible, setVisible] = useState(false);

  const [loading, setLoading] = useState(false);

  const [caps, setCaps] = useState(false);

  const [errors, setErrors] = useState({});

  const pending = useRef(null);

  const forgot = mode === "forgot";

  useEffect(() => {
    return () => {
      pending.current?.abort();
    };
  }, []);

  function switchMode(next) {
    if (pending.current) return;

    setErrors({});
    setVisible(false);
    setCaps(false);
    setMode(next);
  }

  function checkCaps(event) {
    setCaps(
      event.getModifierState("CapsLock")
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (pending.current) return;

    const fields = event.currentTarget.elements;

    const emailField =
      fields.namedItem("email");

    const passwordField =
      fields.namedItem("password");

    const address = emailField.value.trim();

    if (!address || !emailField.validity.valid) {
      setErrors({
        email: "Enter a valid email address.",
      });

      emailField.focus();

      return;
    }

    if (!forgot && !passwordField.value) {
      setErrors({
        password: "Enter your password.",
      });

      passwordField.focus();

      return;
    }

    const controller = new AbortController();

    const { signal } = controller;

    pending.current = controller;

    setLoading(true);
    setVisible(false);
    setErrors({});

    try {
      if (forgot) {
        await axios.post(
          "/password/forgotpassword",
          {
            email: address,
          },
          {
            signal,
            timeout: 12000,
          }
        );

        if (!signal.aborted) {
          setMode("sent");
        }

        return;
      }

      const data = await api("/auth/login", {
        method: "POST",

        body: {
          email: address,
          password: passwordField.value,
        },

        signal,
      });

      if (signal.aborted) return;

      if (
        !data?.user?.id ||
        typeof data.token !== "string" ||
        !data.token.trim()
      ) {
        throw new Error(
          "Login response is missing the account or token."
        );
      }

      saveToken(data.token);

      passwordField.value = "";

      onLogin(data.user);

    } catch (err) {
      if (signal.aborted) return;

      const status =
        err.response?.status ?? err.status;

      if (status === 429) {
        setErrors({
          form:
            "Too many attempts. Please wait and try again.",
        });

      } else if (forgot) {
        setErrors({
          form:
            "Could not request a reset link. Please try again.",
        });

      } else if (status === 404) {
        setErrors({
          email:
            "User not found. Check your email or sign up below.",
        });

        emailField.focus();

      } else if (status === 401) {
        setErrors({
          password:
            "Incorrect password. Please try again.",
        });

        passwordField.focus();

        passwordField.select();

      } else {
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

  if (mode === "sent") {
    return (
      <div className="success">
        <MailCheck aria-hidden="true" />

        <h1>Check your inbox</h1>

        <p role="status">
          If an account exists for this email,
          you’ll receive a password reset link.
        </p>

        <button
          type="button"
          className="primary"
          onClick={() => switchMode("login")}
        >
          Back to log in
        </button>
      </div>
    );
  }

  return (
    <>
      <h1>
        {forgot
          ? "Forgot password?"
          : "Welcome back"}
      </h1>

      <p className="intro">
        {forgot
          ? "Enter your PocketFlow email to request a password reset link."
          : "Log in to your PocketFlow account."}
      </p>

      <form
        key={mode}
        method="post"
        noValidate
        onSubmit={handleSubmit}
        aria-busy={loading}
      >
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
            autoComplete={
              forgot ? "email" : "username"
            }
            placeholder="you@example.com"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus={forgot}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors({});
            }}
            aria-invalid={Boolean(errors.email)}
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
          {errors.email}
        </p>

        {!forgot && (
          <>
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
                  visible ? "text" : "password"
                }
                autoComplete="current-password"
                placeholder="Enter your password"
                onKeyDown={checkCaps}
                onKeyUp={checkCaps}
                onBlur={() => setCaps(false)}
                onChange={() => setErrors({})}
                aria-invalid={Boolean(
                  errors.password
                )}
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
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>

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
          </>
        )}

        <button
          className="primary"
          type="submit"
          disabled={loading}
        >
          {loading
            ? forgot
              ? "Sending…"
              : "Logging in…"
            : forgot
            ? "Send reset link"
            : "Log in"}

          {loading ? (
            <LoaderCircle
              className="wait"
              size={19}
              aria-hidden="true"
            />
          ) : (
            <ArrowRight
              size={19}
              aria-hidden="true"
            />
          )}
        </button>

        {errors.form && (
          <p
            className="help error"
            role="alert"
          >
            {errors.form}
          </p>
        )}
      </form>

      <p className="note">
        <button
          type="button"
          disabled={loading}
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
      </p>

      {!forgot && (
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
      )}
    </>
  );
}