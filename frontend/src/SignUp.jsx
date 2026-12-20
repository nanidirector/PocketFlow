import {
  useRef,
  useState
} from "react";

import {
  Mail,
  LockKeyhole,
  UserRound,
  Phone,
  ArrowRight,
  CircleCheck
} from "lucide-react";

import Field from "./Field.jsx";

import { api } from "./api.js";

function Policy({
  id,
  title,
  children
}) {
  const dialog = useRef(null);

  return (
    <>
      <a
        href={"#" + id}
        onClick={event => {
          event.preventDefault();

          dialog.current.showModal();
        }}
      >
        {title}
      </a>

      <dialog
        className="wf-policy"
        ref={dialog}
        aria-labelledby={id}
      >
        <h2 id={id}>
          {title}
        </h2>

        <p>{children}</p>

        <button
          className="primary"
          type="button"
          onClick={() => dialog.current.close()}
        >
          Close
        </button>
      </dialog>
    </>
  );
}

export default function Signup({ onLogin }) {
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [created, setCreated] = useState(null);

  async function submit(event) {
    event.preventDefault();

    if (busy) {
      return;
    }

    const data = new FormData(
      event.currentTarget
    );

    const name = data.get("name").trim();

    const email = data.get("email").trim();

    const phone = data.get("phone").trim();

    const password = data.get("password");

    if (!name) {
      return setError("Enter your full name.");
    }

    if (
      !password.trim() ||
      [...password].length < 8
    ) {
      return setError(
        "Use at least 8 characters for your password."
      );
    }

    setError("");

    setBusy(true);

    try {
      const result = await api(
        "/auth/signup",
        {
          method: "POST",

          body: {
            name,
            email,
            phone,
            password,
            accepted: data.has("accepted")
          }
        }
      );

      setCreated(result);
    } catch (err) {
      setError(
        err.status === 409
          ? "User already exists. Try logging in."
          : err.message
      );
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <div className="success">
        <CircleCheck />

        <h1>Welcome to PocketFlow!</h1>

        <p role="status">
          {created.welcomeQueued
            ? "Your welcome email is on its way. You can log in now."
            : "Your account is ready. We couldn’t send the welcome email, but you can log in now."}
        </p>

        <button
          className="primary"
          autoFocus
          onClick={onLogin}
        >
          Log in
          <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="wf-auth">
      <h1>Create an account</h1>

      <p className="intro">
        Start tracking your expenses with AI.
      </p>

      <form
        method="post"
        onSubmit={submit}
        onInput={() => setError("")}
        aria-busy={busy}
      >
        <fieldset disabled={busy}>
          <Field
            icon={UserRound}
            label="Full name"
            name="name"
            placeholder="Your full name"
            autoComplete="name"
            maxLength={100}
          />

          <Field
            icon={Mail}
            label="Email address"
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            maxLength={254}
            hint="Use a real address. We’ll send your welcome email here."
          />

          <Field
            icon={Phone}
            label="Phone number"
            name="phone"
            type="tel"
            placeholder="9876543210"
            autoComplete="tel-national"
            inputMode="numeric"
            pattern="[0-9]{10}"
            title="Enter 10 digits without spaces."
            hint="Enter your 10-digit mobile number."
          />

          <Field
            icon={LockKeyhole}
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            placeholder="Create a password"
            hint="Use at least 8 characters."
          />

          <div className="wf-consent">
            <input
              id="accepted"
              type="checkbox"
              name="accepted"
              required
              aria-labelledby="agreement"
            />

            <div id="agreement">
              <label htmlFor="accepted">
                I agree to the{" "}
              </label>

              <Policy
                id="terms"
                title="Terms of Service"
              >
                Use PocketFlow for your own records.
                Keep your login private. Check automatic
                categories and totals before relying on
                them. Premium members can compare
                spending totals with other members.
              </Policy>

              {" and "}

              <Policy
                id="privacy"
                title="Privacy Policy"
              >
                PocketFlow stores your name, email,
                phone, password hash, agreement time
                and transactions. Brevo handles account
                emails. Your descriptions are sent to
                Gemini for categorization. Premium
                members can see participant names and
                totals. This browser stores your login
                token and display preferences.
              </Policy>

              .
            </div>
          </div>

          {error && (
            <p
              className="wf-error"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            className="primary"
            type="submit"
          >
            {busy
              ? "Creating account…"
              : "Create account"}

            <ArrowRight size={18} />
          </button>
        </fieldset>
      </form>

      <p className="note">
        Already have an account?

        <button
          type="button"
          disabled={busy}
          onClick={onLogin}
        >
          Log in
        </button>
      </p>
    </div>
  );
}