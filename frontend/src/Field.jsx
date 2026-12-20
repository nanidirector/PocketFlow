import { useState } from "react";

import {
  Eye,
  EyeOff
} from "lucide-react";

export default function Field({
  icon: Icon,
  label,
  name,
  type = "text",
  hint,
  ...props
}) {
  const [show, setShow] = useState(false);

  const [caps, setCaps] = useState(false);

  const secret = type === "password";

  return (
    <div className="wf-field">
      <label htmlFor={name}>
        {label}
      </label>

      <div className="control">
        <Icon
          size={18}
          aria-hidden="true"
        />

        {type === "tel" && (
          <span>+91</span>
        )}

        <input
          id={name}
          name={name}
          type={secret && show ? "text" : type}
          required
          aria-describedby={name + "-hint"}
          onKeyUp={event => {
            if (secret) {
              setCaps(
                event.getModifierState("CapsLock")
              );
            }
          }}
          onBlur={() => setCaps(false)}
          {...props}
        />

        {secret && (
          <button
            className="toggle"
            type="button"
            onClick={() => setShow(!show)}
            aria-label={
              show
                ? "Hide password"
                : "Show password"
            }
          >
            {show ? (
              <EyeOff size={18} />
            ) : (
              <Eye size={18} />
            )}
          </button>
        )}
      </div>

      <small
        id={name + "-hint"}
        aria-live="polite"
      >
        {hint}

        {caps && " Caps Lock is on."}
      </small>
    </div>
  );
}