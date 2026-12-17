import { useState } from "react";

import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  CircleCheck,
} from "lucide-react";

// Backend signup API
const signupUrl = "http://127.0.0.1:3001/api/auth/signup";

// Initial form values
const emptyForm = {
  name: "",
  email: "",
  password: "",
};

// Form field configuration
const fields = [
  {
    name: "name",
    label: "Full name",
    type: "text",
    placeholder: "Enter your full name",
    icon: UserRound,
  },
  {
    name: "email",
    label: "Email address",
    type: "email",
    placeholder: "you@example.com",
    icon: Mail,
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    placeholder: "Create a password",
    icon: LockKeyhole,
  },
];

// Frontend validation
function validate({ name, email, password }) {
  const errors = {};

  const address = email.trim();

  const emailPattern =
    /^[^\s@.]+(?:\.[^\s@.]+)*@[^\s@.]+(?:\.[^\s@.]+)+$/;

  // Name validation
  if (!name.trim()) {
    errors.name = "Enter your full name.";
  } else if (name.trim().length > 100) {
    errors.name = "Use up to 100 characters.";
  }

  // Email validation
  if (!address) {
    errors.email = "Enter your email address.";
  } else if (
    address.length > 254 ||
    !emailPattern.test(address)
  ) {
    errors.email = "Use an address like you@example.com.";
  }

  // Password validation
  const remaining = 8 - [...password].length;

  if (!password.trim()) {
    errors.password = "Enter a password.";
  } else if (remaining > 0) {
    errors.password = `Add ${remaining} more character${
      remaining === 1 ? "" : "s"
    }.`;
  }

  return errors;
}

export default function Signup({ onLogin }) {
  // Form states
  const [formData, setFormData] = useState(emptyForm);
  const [touched, setTouched] = useState({});

  // Password states
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  // API states
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(false);

  // Error states
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");

  const errors = validate(formData);

  if (emailError) {
    errors.email = emailError;
  }

  // Handle input changes
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (name === "email") {
      setEmailError("");
    }

    setFormError("");
  }

  // Handle input focus loss
  function handleBlur(event) {
    const { name } = event.target;

    setTouched((previous) => ({
      ...previous,
      [name]: true,
    }));

    if (name === "password") {
      setCapsLock(false);
    }
  }

  // Detect Caps Lock
  function checkCapsLock(event) {
    setCapsLock(
      event.getModifierState("CapsLock")
    );
  }

  // Handle signup submission
  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    const form = event.currentTarget;

    setTouched({
      name: true,
      email: true,
      password: true,
    });

    // Check validation errors
    const firstInvalid = fields.find(
      (field) => errors[field.name]
    );

    if (firstInvalid) {
      form.elements
        .namedItem(firstInvalid.name)
        .focus();

      return;
    }

    setLoading(true);
    setFormError("");
    setShowPassword(false);
    setCapsLock(false);

    try {
      // Send signup request
      const response = await fetch(signupUrl, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(formData),

        signal: AbortSignal.timeout(15000),
      });

      // Handle duplicate email
      if (response.status === 409) {
        setEmailError("User already exists");

        form.elements
          .namedItem("email")
          .focus();

        return;
      }

      // Handle other errors
      if (response.status !== 201) {
        const data = await response
          .json()
          .catch(() => null);

        setFormError(
          data?.message ||
            "Could not create account. Please try again."
        );

        return;
      }

      // Successful registration
      setFormData(emptyForm);
      setTouched({});
      setCreated(true);
    } catch (error) {
      setFormError(
        error.name === "TimeoutError"
          ? "Signup timed out. Please try again."
          : "Cannot reach the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Successful registration screen
  if (created) {
    return (
      <div className="success">
        <CircleCheck aria-hidden="true" />

        <h1>Account created!</h1>

        <p role="status">
          Welcome to PocketFlow. Your account is ready.
        </p>

        <button
          className="primary"
          type="button"
          autoFocus
          onClick={onLogin}
        >
          Log in

          <ArrowRight
            size={20}
            aria-hidden="true"
          />
        </button>
      </div>
    );
  }

  // Signup form
  return (
    <>
      <h1>Create your account</h1>

      <p className="intro">
        Sign up to track your everyday spending.
      </p>

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        aria-busy={loading}
      >
        {fields.map(
          ({
            name,
            label,
            type,
            placeholder,
            icon: Icon,
          }) => {
            const isPassword = name === "password";

            const error = touched[name]
              ? errors[name]
              : "";

            const valid =
              !errors[name] &&
              (touched[name] || isPassword);

            let hint = "";

            if (isPassword) {
              hint = formData.password
                ? errors.password ||
                  "Length requirement met."
                : "Use at least 8 characters.";
            }

            return (
              <div key={name}>
                <label htmlFor={name}>
                  {label}
                </label>

                <div
                  className={
                    error
                      ? "control invalid"
                      : "control"
                  }
                >
                  {valid ? (
                    <CircleCheck
                      size={20}
                      color="#16865c"
                      aria-hidden="true"
                    />
                  ) : (
                    <Icon
                      size={20}
                      aria-hidden="true"
                    />
                  )}

                  <input
                    id={name}
                    name={name}
                    type={
                      isPassword && showPassword
                        ? "text"
                        : type
                    }
                    placeholder={placeholder}
                    autoComplete={
                      isPassword
                        ? "new-password"
                        : name
                    }
                    value={formData[name]}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    onKeyDown={
                      isPassword
                        ? checkCapsLock
                        : undefined
                    }
                    onKeyUp={
                      isPassword
                        ? checkCapsLock
                        : undefined
                    }
                    aria-invalid={Boolean(error)}
                    aria-describedby={name + "-help"}
                    readOnly={loading}
                    required
                  />

                  {isPassword && (
                    <button
                      className="toggle"
                      type="button"
                      disabled={loading}
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      onClick={() =>
                        setShowPassword(
                          (previous) => !previous
                        )
                      }
                    >
                      {showPassword ? (
                        <EyeOff size={20} />
                      ) : (
                        <Eye size={20} />
                      )}
                    </button>
                  )}
                </div>

                <p
                  className={
                    error
                      ? "help error"
                      : "help"
                  }
                  id={name + "-help"}
                  aria-live="polite"
                >
                  {error || hint}

                  {isPassword && capsLock && (
                    <strong>
                      {" "}Caps Lock is on.
                    </strong>
                  )}
                </p>
              </div>
            );
          }
        )}

        {/* Signup button */}

        <button
          className="primary"
          type="submit"
          disabled={loading}
        >
          {loading
            ? "Creating account…"
            : "Sign up"}

          {!loading && (
            <ArrowRight
              size={20}
              aria-hidden="true"
            />
          )}
        </button>

        {/* Server error messages */}

        {formError ? (
          <p
            className="help error"
            role="alert"
          >
            {formError}
          </p>
        ) : null}
      </form>

      {/* Navigation to login page */}

      <p className="note">
        Already have an account?

        <button
          type="button"
          onClick={onLogin}
          disabled={loading}
          style={{
            color: "var(--purple)",
            fontWeight: 800,
          }}
        >
          Log in
        </button>
      </p>
    </>
  );
}