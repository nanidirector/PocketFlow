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

// =========================================
// INITIAL FORM VALUES
// =========================================

const emptyForm = {
  name: "",
  email: "",
  password: "",
};

const minLength = 8;

// =========================================
// FORM FIELD CONFIGURATION
// =========================================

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

// =========================================
// VALIDATION FUNCTION
// =========================================

function validate({ name, email, password }) {
  const errors = {};

  // Name validation

  if (!name.trim()) {
    errors.name = "Enter your full name.";
  }

  // Email validation

  const address = email.trim();

  const emailPattern =
    /^[^\s@.]+(?:\.[^\s@.]+)*@[^\s@.]+(?:\.[^\s@.]+)+$/;

  if (!address) {
    errors.email = "Enter your email address.";
  } else if (!emailPattern.test(address)) {
    errors.email = "Use an address like you@example.com.";
  }

  // Password validation

  const remaining = minLength - [...password].length;

  if (!password.trim()) {
    errors.password = "Enter a password.";
  } else if (remaining > 0) {
    errors.password = `Add ${remaining} more character${
      remaining === 1 ? "" : "s"
    }.`;
  }

  return errors;
}

// =========================================
// SIGNUP COMPONENT
// =========================================

export default function Signup() {
  // Form data

  const [formData, setFormData] = useState(emptyForm);

  // Track fields that the user has interacted with

  const [touched, setTouched] = useState({});

  // Password visibility

  const [showPassword, setShowPassword] = useState(false);

  // Caps Lock detection

  const [capsLock, setCapsLock] = useState(false);

  // Submission status

  const [submitted, setSubmitted] = useState(false);

  // Calculate validation errors from current form data

  const errors = validate(formData);

  // =========================================
  // HANDLE INPUT CHANGES
  // =========================================

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // =========================================
  // HANDLE INPUT BLUR
  // =========================================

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

  // =========================================
  // CAPS LOCK DETECTION
  // =========================================

  function checkCapsLock(event) {
    setCapsLock(event.getModifierState("CapsLock"));
  }

  // =========================================
  // FORM SUBMISSION
  // =========================================

  function handleSubmit(event) {
    event.preventDefault();

    // Find the first invalid input

    const firstInvalid = fields.find(
      (field) => errors[field.name]
    );

    // Display all validation errors

    if (firstInvalid) {
      setTouched({
        name: true,
        email: true,
        password: true,
      });

      event.currentTarget.elements
        .namedItem(firstInvalid.name)
        .focus();

      return;
    }

    // Backend API integration will be added later

    // Clear form data

    setFormData(emptyForm);

    setTouched({});

    setShowPassword(false);

    setCapsLock(false);

    setSubmitted(true);
  }

  // =========================================
  // SUCCESS SCREEN
  // =========================================

  if (submitted) {
    return (
      <div className="success">

        <CircleCheck
          size={54}
          aria-hidden="true"
        />

        <h1>Details validated!</h1>

        <p role="status">
          All three fields passed. This demo cleared your
          details without creating an account.
        </p>

        <button
          className="primary"
          type="button"
          autoFocus
          onClick={() => setSubmitted(false)}
        >
          Try again

          <ArrowRight
            size={20}
            aria-hidden="true"
          />
        </button>

      </div>
    );
  }

  // =========================================
  // SIGNUP USER INTERFACE
  // =========================================

  return (
    <>
      {/* Signup heading */}

      <h1>Create your account</h1>

      <p className="intro">
        Sign up to track your everyday spending.
      </p>

      {/* Signup form */}

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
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

            // Dynamic password feedback

            let hint = "";

            if (isPassword) {
              hint = formData.password
                ? errors.password ||
                  "Length requirement met."
                : `Use at least ${minLength} characters.`;
            }

            return (
              <div key={name}>

                {/* Input label */}

                <label htmlFor={name}>
                  {label}
                </label>

                {/* Input container */}

                <div
                  className={
                    error
                      ? "control invalid"
                      : "control"
                  }
                >

                  {/* Dynamic validation icon */}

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

                  {/* Input field */}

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
                    aria-describedby={`${name}-help`}
                    minLength={
                      isPassword
                        ? minLength
                        : undefined
                    }
                    required
                  />

                  {/* Password visibility button */}

                  {isPassword && (

                    <button
                      className="toggle"
                      type="button"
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

                {/* Validation messages */}

                <p
                  className={
                    error
                      ? "help error"
                      : "help"
                  }
                  id={`${name}-help`}
                  aria-live="polite"
                >
                  {error || hint}

                  {isPassword && capsLock && (
                    <strong> Caps Lock is on.</strong>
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
        >
          Sign up

          <ArrowRight
            size={20}
            aria-hidden="true"
          />
        </button>

        {/* Demo information */}

        <p className="note">
          Demo only. Use sample details.
        </p>

      </form>
    </>
  );
}