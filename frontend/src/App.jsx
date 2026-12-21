import {
  useEffect,
  useState
} from "react";

import { Plane } from "lucide-react";

import Landing, {
  ThemeButton
} from "./Landing.jsx";

import Login from "./Login.jsx";

import ResetPassword from "./ResetPassword.jsx";

import Signup from "./SignUp.jsx";

import Expenses from "./Expenses.jsx";

import {
  PageSizeProvider
} from "./Pagination.jsx";

import {
  LeaderboardPage
} from "./Leaderboard.jsx";

import {
  api,
  getToken
} from "./api.js";

import "./site.css";

const path =
  window.location.pathname.replace(/\/+$/, "") ||
  "/";

const params = new URLSearchParams(
  window.location.search
);

const board = path === "/leaderboard";

const isReset =
  path === "/reset-password" ||
  (
    path === "/login" &&
    (
      params.has("reset") ||
      /^#[a-f0-9]{64}$/i.test(
        window.location.hash
      )
    )
  );

const titles = {
  "/": "Expense tracker",
  "/signup": "Sign up",
  "/login": "Log in",
  "/dashboard": "Dashboard",
  "/transactions": "Transactions",
  "/leaderboard": "Leaderboard",
  "/reset-password": "Reset password"
};

const next = params.get("next");

const target = [
  "leaderboard",
  "transactions"
].includes(next)
  ? next
  : "dashboard";

const suffix =
  target === "dashboard"
    ? ""
    : "?next=" + target;

document.title =
  (
    isReset
      ? "Reset password"
      : titles[path] || "Home"
  ) + " | PocketFlow";

let dark = window.matchMedia(
  "(prefers-color-scheme: dark)"
).matches;

try {
  const saved = localStorage.getItem(
    "pf-theme"
  );

  if (saved) {
    dark = saved === "dark";
  }
} catch {}

document.documentElement.toggleAttribute(
  "data-night",
  dark
);

function exit() {
  const redirect =
    board || path === "/transactions"
      ? "?next=" + path.slice(1)
      : "";

  window.location.replace(
    "/login" + redirect
  );
}

export default function App() {
  let page = (
    <Landing logo={<Brand />} />
  );

  if (
    isReset ||
    path === "/signup" ||
    path === "/login"
  ) {
    page = (
      <AuthPage
        signup={path === "/signup"}
      />
    );
  } else if (
    path === "/dashboard" ||
    path === "/transactions" ||
    board
  ) {
    page = <ProtectedPage />;
  }

  return (
    <>
      <style>{styles}</style>

      {page}
    </>
  );
}

function ProtectedPage() {
  const [user, setUser] = useState(null);

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const token = getToken();

    if (!token) {
      return exit();
    }

    const controller = new AbortController();

    const { signal } = controller;

    function checkSession(event) {
      if (
        event.persisted ||
        token !== getToken()
      ) {
        window.location.reload();
      }
    }

    async function loadProfile() {
      try {
        const data = await api(
          "/auth/me",
          { signal }
        );

        if (signal.aborted) return;

        if (getToken() !== token) {
          window.location.reload();

          return;
        }

        if (!data?.user?.id) {
          throw new Error(
            "Invalid user profile."
          );
        }

        if (
          board &&
          ![true, 1].includes(data.user.isPremium)
        ) {
          window.location.replace(
            "/dashboard"
          );

          return;
        }

        setUser(data.user);
      } catch (err) {
        if (signal.aborted) return;

        if (err.status === 401) {
          return exit();
        }

        setFailed(true);
      }
    }

    window.addEventListener(
      "storage",
      checkSession
    );

    window.addEventListener(
      "pageshow",
      checkSession
    );

    loadProfile();

    return () => {
      controller.abort();

      window.removeEventListener(
        "storage",
        checkSession
      );

      window.removeEventListener(
        "pageshow",
        checkSession
      );
    };
  }, []);

  if (!user) {
    return (
      <main className="pf-loading">
        <Brand />

        {failed ? (
          <>
            <p role="alert">
              Couldn’t load your account.
            </p>

            <button
              type="button"
              onClick={() =>
                window.location.reload()
              }
            >
              Try again
            </button>
          </>
        ) : (
          <p role="status">
            Checking your session…
          </p>
        )}
      </main>
    );
  }

  if (board) {
    return (
      <LeaderboardPage
        logo={<Brand />}
        onExit={exit}
      />
    );
  }

  return (
    <PageSizeProvider
      key={user.id}
      userId={user.id}
    >
      <Expenses
        user={user}
        logo={
          <>
            <Brand />

            <ThemeButton />
          </>
        }
        onExit={exit}
      />
    </PageSizeProvider>
  );
}

function AuthPage({ signup }) {
  return (
    <main className="gate">
      <header className="gate-top">
        <a
          href="/"
          aria-label="PocketFlow home"
        >
          <Brand />
        </a>

        <ThemeButton />
      </header>

      <section
        className="panel"
        aria-label={
          isReset
            ? "Reset password"
            : signup
              ? "Sign up"
              : "Log in"
        }
      >
        {isReset ? (
          <ResetPassword />
        ) : signup ? (
          <Signup
            onLogin={() =>
              window.location.assign(
                "/login" + suffix
              )
            }
          />
        ) : (
          <Login
            onSignup={() =>
              window.location.assign(
                "/signup" + suffix
              )
            }
            onLogin={() =>
              window.location.replace(
                "/" + target
              )
            }
          />
        )}
      </section>

      <aside
        className="horizon"
        aria-label="Example savings goal"
      >
        <h2>
          Small steps.

          <em>
            Bigger horizons.
          </em>
        </h2>

        <div
          className="sun"
          aria-hidden="true"
        />

        <Landscape />

        <div
          className="goal"
          style={{
            "--progress": "80%"
          }}
        >
          <Plane aria-hidden="true" />

          <div>
            Japan trip

            <small>
              ₹64,000 of ₹80,000 saved
            </small>
          </div>

          <strong>
            80%
          </strong>
        </div>
      </aside>
    </main>
  );
}

function Brand() {
  return (
    <span className="pf-logo">
      <svg
        viewBox="0 0 40 40"
        width="36"
        height="36"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="wallet"
            x2="1"
            y2="1"
          >
            <stop stopColor="#8064ff" />

            <stop
              offset="1"
              stopColor="#442bc2"
            />
          </linearGradient>
        </defs>

        <rect
          x="5"
          y="11"
          width="27"
          height="19"
          rx="4"
          transform="rotate(-20 5 11)"
          fill="#ff996b"
        />

        <path
          fill="url(#wallet)"
          d="M2 15Q2 9 8 9H25A13.5 13.5 0 0 1 25 36H12Q2 36 2 26Z"
        />

        <path
          fill="white"
          d="M11 30V15H23a6 6 0 0 1 0 12h-5v-4h5a2 2 0 0 0 0-4h-8v11Z"
        />
      </svg>

      PocketFlow
    </span>
  );
}

function Landscape() {
  return (
    <svg
      className="scenery"
      viewBox="0 0 600 800"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="lake"
          x2="0"
          y2="1"
        >
          <stop stopColor="#ffcf9e" />

          <stop
            offset="1"
            stopColor="#8461af"
          />
        </linearGradient>

        <path
          id="pine"
          d="M0 0L-9 26-5 24-14 45-8 42-18 66H18L8 42 14 45 5 24 9 26Z"
        />
      </defs>

      {Array.from(
        { length: 48 },
        (_, i) => (
          <circle
            key={i}
            cx={(i * 137) % 600}
            cy={(i * i * 31) % 320}
            r={i % 5 ? 1 : 1.7}
            fill="#ffffff99"
          />
        )
      )}

      <path
        fill="none"
        stroke="#543972"
        strokeWidth="3"
        strokeLinecap="round"
        d="M219 355q10-2 16 6q3-10 13-12M257 323q7 0 11 5q3-6 10-7M190 322q6 1 9 5q1-7 7-8"
      />

      <path
        fill="#de879c"
        d="M0 400L100 375 209 427 257 413 341 461 455 411 487 417 600 350V510H0Z"
      />

      <path
        fill="#ac70a3"
        d="M0 414Q84 382 122 337H150Q202 410 320 457L365 469 456 441 600 369V510H0Z"
      />

      <path
        fill="#ffe7d7"
        d="M85 370Q108 354 122 337H150Q160 352 185 374L154 361 159 378 136 355 125 371 124 358Z"
      />

      <path
        fill="#77559f"
        d="M0 375L73 406 107 410 163 446 290 479 393 460 496 407 600 386V512H0Z"
      />

      <path
        fill="url(#lake)"
        d="M0 488H600V680H0Z"
      />

      {Array.from(
        { length: 22 },
        (_, i) => (
          <ellipse
            key={i}
            cx={365 + 28 * Math.sin(i * 3.5)}
            cy={492 + i * 5}
            rx={55 - i * 2}
            ry="1.4"
            fill="#fff2caad"
          />
        )
      )}

      <path
        fill="#554694"
        d="M0 407Q89 432 145 472L277 506H0ZM600 419L520 465 429 497H600Z"
      />

      <path
        fill="#382e75"
        d="M0 454Q135 527 259 540L0 569ZM600 448Q531 510 383 544L600 588Z"
      />

      <path
        fill="#241f59"
        d="M0 505Q300 729 600 505V800H0Z"
      />

      <g fill="#191840">
        <path
          d="M0 545Q300 763 600 545V800H0Z"
        />

        {Array.from(
          { length: 51 },
          (_, i) => (
            <use
              key={i}
              href="#pine"
              x={i * 12}
              y={
                609 -
                ((i - 25) ** 2) / 5 +
                (i * 37) % 31
              }
            />
          )
        )}
      </g>
    </svg>
  );
}

const styles = `
  .gate,
  .px-site:has(.px-hero) {
    background:
      radial-gradient(
        ellipse 52% 460px at 4% -120px,
        var(--px-glow),
        transparent
      ),
      radial-gradient(
        ellipse 40% 420px at 92% -140px,
        var(--px-peach),
        transparent
      ),
      var(--px-bg);
  }

  .gate {
    display: grid;

    grid-template-columns: 1fr 1fr;
    grid-template-rows: auto 1fr;

    gap: 20px;

    padding: 20px;

    min-height: 100svh;
  }

  .gate-top,
  .gate .panel {
    width: min(92%, 470px);
    margin: auto;
  }

  .gate-top {
    display: flex;
    align-items: center;
    justify-content: space-between;

    padding-top: 8px;
  }

  .gate-top a {
    color: var(--ink);
    text-decoration: none;
  }

  .gate .panel,
  .px-demo {
    box-shadow:
      0 28px 60px -28px #24166245,
      0 4px 12px #251b4f0c;
  }

  .gate .panel {
    background: var(--px-card);

    border: 1px solid var(--px-line);

    padding: clamp(24px, 3vw, 38px);

    border-radius: 24px;
  }

  .gate .panel h1 {
    font-size: clamp(28px, 2.65vw, 36px);
    letter-spacing: -0.045em;
  }

  .gate .control:focus-within {
    border-color: var(--px-violet);

    box-shadow: 0 0 0 4px #906cff26;
  }

  .gate .control.invalid {
    border-color: var(--red);
  }

  .gate .note button,
  .gate .note a {
    color: var(--purple);
    font-weight: 800;
  }

  .gate .note button:hover,
  .gate .note a:hover {
    text-decoration: underline;
  }

  .gate a.primary {
    text-decoration: none;
  }

  .gate .primary:disabled {
    opacity: 0.75;
    cursor: wait;
  }

  .gate .horizon {
    background:
      radial-gradient(
        ellipse at 96% 8%,
        #35d0ce66,
        transparent 42%
      ),
      radial-gradient(
        ellipse at 0% 32%,
        #f981b570,
        transparent 40%
      ),
      linear-gradient(
        #261d66,
        #6950c7 26%,
        #ffb098 52%,
        #ffe398 63%
      );
  }

  .gate .horizon::before {
    content: "";

    position: absolute;
    inset: 0;

    background:
      linear-gradient(
        #ffffff12 1px,
        transparent 1px
      ),
      linear-gradient(
        90deg,
        #ffffff12 1px,
        transparent 1px
      );

    background-size: 58px 58px;

    mask-image: linear-gradient(
      black,
      transparent 47%
    );
  }

  @media (prefers-reduced-motion: no-preference) {
    .gate .goal {
      transition: transform 0.25s ease;
    }

    .gate .goal:hover {
      transform: translate(-50%, -6px);
    }

    .gate .primary:hover svg {
      transform: translateX(5px);
    }

    .gate .wait {
      animation: pf-turn 0.9s linear infinite;
    }

    @keyframes pf-turn {
      to {
        transform: rotate(360deg);
      }
    }
  }

  @media (max-width: 850px) {
    .gate {
      grid-template-columns: 1fr;
      padding: 16px;
    }

    .gate .horizon {
      display: none;
    }

    .gate-top,
    .gate .panel {
      width: min(100%, 470px);
    }

    .gate .panel {
      padding: clamp(18px, 5vw, 32px);
    }

    .gate .note {
      gap: 5px;
      flex-wrap: wrap;
    }

    .gate .note::before,
    .gate .note::after {
      display: none;
    }
  }

  @media (max-height: 760px) {
    .gate .panel {
      padding-block: 22px;
    }

    .gate {
      gap: 12px;
    }
  }
`;