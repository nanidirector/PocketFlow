import { useEffect, useState } from "react";

import { Plane } from "lucide-react";

import Landing, { ThemeButton } from "./Landing.jsx";

import Login from "./Login.jsx";

import Signup from "./Signup.jsx";

import Expenses from "./Expenses.jsx";

import { LeaderboardPage } from "./Leaderboard.jsx";

import { api, getToken } from "./api.js";

import "./site.css";

// ==========================================
// CURRENT PAGE AND NAVIGATION
// ==========================================

const path =
  window.location.pathname.replace(/\/+$/, "") || "/";

const board = path === "/leaderboard";

const nextBoard =
  new URLSearchParams(window.location.search)
    .get("next") === "leaderboard";

// ==========================================
// DYNAMIC BROWSER TAB TITLES
// ==========================================

const titles = {
  "/": "Expense tracker",
  "/signup": "Sign up",
  "/login": "Log in",
  "/dashboard": "Daily expenses",
  "/leaderboard": "Leaderboard",
};

document.title =
  (titles[path] || "Home") + " | PocketFlow";

// ==========================================
// RESTORE DARK MODE PREFERENCE
// ==========================================

const saved = localStorage.getItem("pf-theme");

document.documentElement.toggleAttribute(
  "data-night",
  saved
    ? saved === "dark"
    : window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches
);

// ==========================================
// SESSION EXIT
// ==========================================

function exit() {
  window.location.replace(
    board
      ? "/login?next=leaderboard"
      : "/login"
  );
}

// ==========================================
// MAIN APPLICATION
// ==========================================

export default function App() {
  let page = <Landing logo={<Brand />} />;

  if (path === "/signup" || path === "/login") {
    page = (
      <AuthPage signup={path === "/signup"} />
    );
  } else if (path === "/dashboard" || board) {
    page = <ProtectedPage />;
  }

  return (
    <>
      <style>{styles}</style>

      {page}
    </>
  );
}

// ==========================================
// PROTECTED PAGES
// ==========================================

function ProtectedPage() {
  const [user, setUser] = useState(null);

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const token = getToken();

    // Redirect unauthenticated users.

    if (!token) {
      return exit();
    }

    const controller = new AbortController();

    const { signal } = controller;

    // Detect account changes across browser tabs.

    function checkSession(event) {
      if (
        event.persisted ||
        token !== getToken()
      ) {
        window.location.reload();
      }
    }

    // Verify the JWT and fetch the current user.

    async function loadProfile() {
      try {
        const data = await api(
          "/auth/me",
          { signal }
        );

        if (signal.aborted) return;

        if (getToken() !== token) {
          return window.location.reload();
        }

        if (!data?.user?.id) {
          throw new Error("Invalid profile.");
        }

        // Only premium users can access
        // the leaderboard page.

        if (board && !data.user.isPremium) {
          return window.location.replace(
            "/dashboard"
          );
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

    // Cleanup when the component unmounts.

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

  // ==========================================
  // LOADING AND ERROR SCREEN
  // ==========================================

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

  // ==========================================
  // PREMIUM LEADERBOARD
  // ==========================================

  if (board) {
    return (
      <LeaderboardPage
        logo={<Brand />}
        onExit={exit}
      />
    );
  }

  // ==========================================
  // EXPENSE DASHBOARD
  // ==========================================

  return (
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
  );
}

// ==========================================
// LOGIN AND SIGNUP LAYOUT
// ==========================================

function AuthPage({ signup }) {
  const suffix = nextBoard
    ? "?next=leaderboard"
    : "";

  return (
    <main className="gate">

      {/* NAVBAR */}

      <header className="gate-top">

        <a
          href="/"
          aria-label="PocketFlow home"
        >
          <Brand />
        </a>

        <ThemeButton />

      </header>

      {/* AUTHENTICATION CARD */}

      <section
        className="panel"
        aria-label={
          signup ? "Sign up" : "Log in"
        }
      >

        {signup ? (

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
                nextBoard
                  ? "/leaderboard"
                  : "/dashboard"
              )
            }
          />

        )}

      </section>

      {/* RIGHT SIDE ILLUSTRATION */}

      <aside
        className="horizon"
        aria-label="Example savings goal"
      >

        <h2>
          Small steps.
          <em>Bigger horizons.</em>
        </h2>

        <div
          className="sun"
          aria-hidden="true"
        />

        <Landscape />

        {/* SAMPLE SAVINGS GOAL */}

        <div
          className="goal"
          style={{ "--progress": "80%" }}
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

// ==========================================
// POCKETFLOW LOGO
// ==========================================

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

// ==========================================
// CUSTOM LANDSCAPE ILLUSTRATION
// ==========================================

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

      {/* STARS */}

      {Array.from({ length: 48 }, (_, index) => (
        <circle
          key={index}
          cx={(index * 137) % 600}
          cy={(index * index * 31) % 320}
          r={index % 5 ? 1 : 1.7}
          fill="#ffffff99"
        />
      ))}

      {/* BIRDS */}

      <path
        fill="none"
        stroke="#543972"
        strokeWidth="3"
        strokeLinecap="round"
        d="M219 355q10-2 16 6q3-10 13-12M257 323q7 0 11 5q3-6 10-7M190 322q6 1 9 5q1-7 7-8"
      />

      {/* DISTANT MOUNTAINS */}

      <path
        fill="#de879c"
        d="M0 400L100 375 209 427 257 413 341 461 455 411 487 417 600 350V510H0Z"
      />

      <path
        fill="#ac70a3"
        d="M0 414Q84 382 122 337H150Q202 410 320 457L365 469 456 441 600 369V510H0Z"
      />

      {/* SNOW ON MOUNT FUJI */}

      <path
        fill="#ffe7d7"
        d="M85 370Q108 354 122 337H150Q160 352 185 374L154 361 159 378 136 355 125 371 124 358Z"
      />

      <path
        fill="#77559f"
        d="M0 375L73 406 107 410 163 446 290 479 393 460 496 407 600 386V512H0Z"
      />

      {/* LAKE */}

      <path
        fill="url(#lake)"
        d="M0 488H600V680H0Z"
      />

      {/* SUNLIGHT REFLECTION */}

      {Array.from({ length: 22 }, (_, index) => (
        <ellipse
          key={index}
          cx={
            365 + 28 * Math.sin(index * 3.5)
          }
          cy={492 + index * 5}
          rx={55 - index * 2}
          ry="1.4"
          fill="#fff2caad"
        />
      ))}

      {/* FOREGROUND HILLS */}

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

      {/* FOREST */}

      <g fill="#191840">

        <path
          d="M0 545Q300 763 600 545V800H0Z"
        />

        {Array.from({ length: 51 }, (_, index) => (
          <use
            key={index}
            href="#pine"
            x={index * 12}
            y={
              609 -
              ((index - 25) ** 2) / 5 +
              (index * 37) % 31
            }
          />
        ))}

      </g>

    </svg>
  );
}

// ==========================================
// ADDITIONAL UI STYLING
// ==========================================

const styles = `

/* Soft gradient background */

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

/* Authentication layout */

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

/* Header */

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

/* Layered shadows */

.gate .panel,
.px-demo {
  box-shadow:
    0 28px 60px -28px #24166245,
    0 4px 12px #251b4f0c;
}

/* Authentication card */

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

/* Input focus effects */

.gate .control:focus-within {
  border-color: var(--px-violet);

  box-shadow: 0 0 0 4px #906cff26;
}

.gate .control.invalid {
  border-color: var(--red);
}

/* Secondary navigation */

.gate .note button {
  color: var(--purple);
  font-weight: 800;
}

.gate .note button:hover {
  text-decoration: underline;
}

.gate .primary:disabled {
  opacity: 0.75;
  cursor: wait;
}

/* Layered sunset gradient */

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

/* Subtle background grid */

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

/* Hover effects and animations */

@media (prefers-reduced-motion: no-preference) {

  .gate .goal {
    transition: transform 0.25s;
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

/* Mobile layout */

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

/* Smaller laptop screens */

@media (max-height: 760px) {

  .gate .panel {
    padding-block: 22px;
  }

  .gate {
    gap: 12px;
  }
}

`;