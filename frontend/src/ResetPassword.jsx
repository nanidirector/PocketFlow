import { useEffect, useState } from "react";
import axios from "axios";
import { LockKeyhole, Eye, EyeOff } from "lucide-react";
import { clearToken } from "./api.js";

function PasswordField({ id, label, busy }) {
  const [show, setShow] = useState(false);

  return (
    <>
      <label htmlFor={id}>
        {label}
      </label>

      <div className="control">
        <LockKeyhole
          size={19}
          aria-hidden="true"
        />

        <input
          id={id}
          name={id}
          type={show ? "text" : "password"}
          autoComplete="new-password"
          placeholder={label}
          readOnly={busy}
          required
        />

        <button
          type="button"
          className="toggle"
          aria-label={`${show ? "Hide" : "Show"} ${label.toLowerCase()}`}
          onClick={() => setShow(!show)}
        >
          {show ? (
            <EyeOff size={19} />
          ) : (
            <Eye size={19} />
          )}
        </button>
      </div>

      <div className="help" />
    </>
  );
}

export default function ResetPassword() {
  const [requestId] = useState(() =>
    new URLSearchParams(
      window.location.search
    ).get("requestId")
  );

  const [token, setToken] = useState(
    () => window.location.hash.slice(1)
  );

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [done, setDone] = useState(false);

  useEffect(() => {
    document.title =
      "Reset password | PocketFlow";

    window.history.replaceState(
      null,
      "",
      "/reset-password"
    );
  }, []);

  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    const fields = new FormData(
      event.currentTarget
    );

    const password = fields.get("newPassword");

    if (
      !password?.trim() ||
      [...password].length < 15
    ) {
      return setError(
        "Use at least 15 characters."
      );
    }

    if (
      password !== fields.get("confirmPassword")
    ) {
      return setError(
        "The passwords do not match."
      );
    }

    setBusy(true);
    setError("");

    try {
      const { data } = await axios.post(
        "/password/resetpassword",
        {
          requestId,
          token,
          password,
        },
        {
          timeout: 15000,
        }
      );

      if (!data?.message) {
        return setError(
          "Check the reset API and Vite proxy."
        );
      }

      clearToken();

      setToken("");

      setDone(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update your password. Try again."
      );
    } finally {
      setBusy(false);
    }
  }

  if (
    done ||
    !requestId ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return (
      <>
        <h1>
          {done
            ? "Password updated"
            : "Reopen your email"}
        </h1>

        <p className="intro" role="status">
          {done
            ? "Log in with your new password."
            : "Open the full link in your newest email or request another reset link."}
        </p>

        <a className="primary" href="/login">
          Back to log in
        </a>
      </>
    );
  }

  return (
    <>
      <h1>Create a new password</h1>

      <p className="intro">
        Use at least 15 characters.
      </p>

      <form
        method="post"
        onSubmit={submit}
        onInput={() => setError("")}
      >
        <PasswordField
          id="newPassword"
          label="New password"
          busy={busy}
        />

        <PasswordField
          id="confirmPassword"
          label="Confirm password"
          busy={busy}
        />

        {error && (
          <p className="help error" role="alert">
            {error}
          </p>
        )}

        <button
          className="primary"
          type="submit"
          disabled={busy}
        >
          {busy
            ? "Updating…"
            : "Update password"}
        </button>
      </form>

      <p className="note">
        <a href="/login">
          Back to log in
        </a>
      </p>
    </>
  );
}