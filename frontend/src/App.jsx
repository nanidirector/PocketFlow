import { useEffect, useState } from "react";
import { Plane } from "lucide-react";

import Login from "./Login.jsx";
import Signup from "./Signup.jsx";

// Sample savings goal
const trip = {
  name: "Japan trip",
  saved: 64000,
  target: 80000,
};

// Indian currency formatter
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

// Main application component
export default function App() {
  // Controls which page is displayed
  const [signup, setSignup] = useState(false);

  // Update browser tab title
  useEffect(() => {
    document.title = signup
      ? "Sign up | PocketFlow"
      : "Log in | PocketFlow";
  }, [signup]);

  return (
    <main className="page">
      {/* PocketFlow branding */}
      <Brand />

      {/* Landscape illustration */}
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

        <SavingsGoal goal={trip} />
      </aside>

      {/* Login and signup navigation */}
      <section
        className="panel"
        aria-label={signup ? "Sign up" : "Log in"}
      >
        {signup ? (
          <Signup
            onLogin={() => setSignup(false)}
          />
        ) : (
          <Login
            onSignup={() => setSignup(true)}
          />
        )}
      </section>
    </main>
  );
}

// PocketFlow logo and branding
function Brand() {
  return (
    <div className="brand">
      <svg
        width="40"
        height="40"
        viewBox="0 0 40 40"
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
    </div>
  );
}

// Reusable savings goal component
function SavingsGoal({ goal }) {
  const { name, saved, target } = goal;

  const percent =
    target > 0
      ? Math.round((saved / target) * 100)
      : 0;

  const progress = Math.min(
    100,
    Math.max(0, percent)
  );

  return (
    <div
      className="goal"
      style={{ "--progress": `${progress}%` }}
    >
      <Plane aria-hidden="true" />

      <div>
        {name}

        <small>
          {rupees.format(saved)} of{" "}
          {rupees.format(target)} saved
        </small>
      </div>

      <strong>{progress}%</strong>
    </div>
  );
}

// Custom landscape illustration
function Landscape() {
  return (
    <svg
      className="scenery"
      viewBox="0 0 600 800"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        {/* Lake gradient */}

        <linearGradient
          id="lake"
          x2="0"
          y2="1"
        >
          <stop stopColor="#ffcc9d" />

          <stop
            offset="0.52"
            stopColor="#d090ac"
          />

          <stop
            offset="1"
            stopColor="#6b58ac"
          />
        </linearGradient>

        {/* Decorative star */}

        <path
          id="spark"
          fill="#fff4cf"
          d="M0-14Q1-1 12 0Q1 1 0 14Q-1 1-12 0Q-1-1 0-14"
        />

        {/* Pine tree */}

        <path
          id="pine"
          d="M0 0L-6 19-3 17-10 33-5 30-14 49-8 46-17 64H17L8 46 14 49 5 30 10 33 3 17 6 19Z"
        />
      </defs>

      {/* Animated stars */}

      {Array.from({ length: 55 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 137) % 600}
          cy={(i * i * 31 + i * 17) % 321}
          r={i % 5 === 0 ? 1.6 : 0.9}
          fill="#ffffff99"
        />
      ))}

      {/* Large sparkling stars */}

      <use
        href="#spark"
        x="516"
        y="89"
      />

      <use
        href="#spark"
        transform="translate(66 251) scale(.75)"
      />

      <use
        href="#spark"
        transform="translate(479 291) scale(.5)"
      />

      {/* Flying birds */}

      <path
        fill="none"
        stroke="#503c74"
        strokeWidth="2.4"
        strokeLinecap="round"
        d="M219 355q10-2 16 6q3-10 13-12M257 323q7 0 11 5q3-6 10-7M190 322q6 1 9 5q1-7 7-8"
      />

      {/* Distant mountains */}

      <path
        fill="#df8798"
        d="M0 400L100 375 209 427 257 413 341 461 455 411 487 417 600 350V510H0Z"
      />

      {/* Mount Fuji */}

      <path
        fill="#ae71a0"
        d="M0 414Q84 382 122 337H150Q202 410 320 457L365 469 456 441 600 369V510H0Z"
      />

      {/* Sunlit mountain slope */}

      <path
        fill="#cf819e"
        d="M142 337H150Q202 410 320 457L224 438 168 403Z"
      />

      {/* Snow-covered mountain peak */}

      <path
        fill="#ffe7d7"
        d="M85 370Q108 354 122 337H150Q160 352 185 374L154 361 159 378 136 355 125 371 124 358Z"
      />

      {/* Middle mountains */}

      <path
        fill="#77559f"
        d="M0 375L73 406 107 410 163 446 290 479 393 460 496 407 600 386V512H0Z"
      />

      {/* Lake */}

      <path
        fill="url(#lake)"
        d="M0 488H600V680H0Z"
      />

      {/* Sunlight reflections */}

      {Array.from({ length: 23 }, (_, i) => (
        <ellipse
          key={i}
          cx={365 + 28 * Math.sin(i * 3.5)}
          cy={492 + i * 5}
          rx={55 - i * 2}
          ry="1.4"
          fill="#fff2caad"
        />
      ))}

      {/* Near mountains */}

      <path
        fill="#554694"
        d="M0 407Q89 432 145 472L277 506H0ZM600 419L520 465 429 497H600Z"
      />

      {/* Dark mountain layer */}

      <path
        fill="#382e75"
        d="M0 454Q135 527 259 540L0 569ZM600 448Q531 510 383 544L600 588Z"
      />

      {/* Foreground hills */}

      <path
        fill="#241f59"
        d="M0 505Q300 729 600 505V800H0Z"
      />

      {/* Pine forest */}

      <g fill="#191840">
        <path
          d="M0 545Q300 763 600 545V800H0Z"
        />

        {Array.from({ length: 51 }, (_, i) => {
          const x = i * 12;

          const y =
            609 -
            ((i - 25) ** 2) / 5 +
            (i * 37) % 31;

          const size =
            0.85 + ((i * 7) % 11) / 16;

          return (
            <use
              key={i}
              href="#pine"
              transform={`translate(${x} ${y}) scale(${size})`}
            />
          );
        })}
      </g>
    </svg>
  );
}