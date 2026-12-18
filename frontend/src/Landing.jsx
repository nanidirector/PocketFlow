import { useState } from "react";

import {
  Moon,
  Sun,
  ArrowRight,
  ArrowDown,
  Crown,
  Plus,
  ReceiptText,
  CalendarDays,
  ListFilter,
  Coffee,
  Train,
  ShoppingBag,
  Utensils,
  Fuel,
  Film,
  Bike,
} from "lucide-react";

// ==========================================
// INTERACTIVE DEMO DATA
// ==========================================

const week = [
  ["Mon", "Metro pass", 480, Train],
  ["Tue", "Coffee", 210, Coffee],
  ["Wed", "Groceries", 860, ShoppingBag],
  ["Thu", "Lunch", 390, Utensils],
  ["Fri", "Petrol", 640, Fuel],
  ["Sat", "Movie tickets", 1120, Film],
  ["Sun", "Bike rental", 580, Bike],
];

// ==========================================
// FEATURES
// ==========================================

const features = [
  [
    ReceiptText,
    "Log a purchase",
    "Enter an amount, a description and a category. Remove duplicates in a tap.",
  ],
  [
    ListFilter,
    "Find the little things",
    "Filter your history by category to see every lunch, ride or shopping trip.",
  ],
  [
    CalendarDays,
    "Check the month",
    "See today’s total alongside the whole month as you add or remove expenses.",
  ],
];

// ==========================================
// FREQUENTLY ASKED QUESTIONS
// ==========================================

const faq = [
  [
    "Can I start for free?",
    "Yes. Create an account to add expenses, filter your history and see your daily and monthly totals.",
  ],
  [
    "Will I lose my expenses if I log out?",
    "Your saved expenses stay with your account. Log in again to pick up where you left off.",
  ],
  [
    "What can other members see?",
    "Premium members can see names and total spending on the leaderboard. Individual purchases and descriptions stay in your account.",
  ],
];

// ==========================================
// THEME BUTTON
// ==========================================

export function ThemeButton() {
  const [dark, setDark] = useState(
    document.documentElement.hasAttribute("data-night")
  );

  function toggle() {
    document.documentElement.toggleAttribute(
      "data-night",
      !dark
    );

    localStorage.setItem(
      "pf-theme",
      dark ? "light" : "dark"
    );

    setDark(!dark);
  }

  return (
    <button
      className="px-btn px-theme"
      type="button"
      onClick={toggle}
      aria-label={
        dark ? "Use light mode" : "Use dark mode"
      }
    >
      {dark ? (
        <Sun size={18} />
      ) : (
        <Moon size={18} />
      )}
    </button>
  );
}

// ==========================================
// INTERACTIVE EXPENSE PREVIEW
// ==========================================

function SampleWeek() {
  const [selected, setSelected] = useState(5);
  const [hover, setHover] = useState(null);

  const active = hover ?? selected;

  const [day, title, cost, Icon] = week[active];

  const total = week.reduce(
    (sum, entry) => sum + entry[2],
    0
  );

  const max = Math.max(
    ...week.map(entry => entry[2])
  );

  return (
    <section
      className="px-demo"
      aria-label="Interactive sample expenses"
    >
      <svg
        className="px-rays"
        viewBox="0 0 60 60"
        aria-hidden="true"
      >
        <path
          d="M10 26L16 6 M25 34L45 14 M32 49L54 45"
          fill="none"
          stroke="#ff9460"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>

      <div className="px-sky">
        Sample week

        <strong>
          ₹{total.toLocaleString("en-IN")}
        </strong>
      </div>

      <div className="px-line">
        <b>Daily spending</b>
        <small>Choose a day</small>
      </div>

      <div
        className="px-bars"
        onMouseLeave={() => setHover(null)}
      >
        {week.map(([label, , amount], index) => (
          <button
            key={label}
            type="button"
            data-active={index === active}
            aria-label={`${label}, ₹${amount}`}
            aria-pressed={selected === index}

            onMouseEnter={() => setHover(index)}
            onFocus={() => setHover(index)}
            onBlur={() => setHover(null)}

            onClick={() => {
              setSelected(index);
              setHover(null);
            }}
          >
            <span
              style={{
                height: `${(amount / max) * 86}%`,
              }}
            />

            {label}
          </button>
        ))}
      </div>

      <div
        className="px-receipt"
        aria-live="polite"
      >
        <Icon size={21} />

        <b>{title}</b>

        <small>{day}</small>

        <strong>
          ₹{cost.toLocaleString("en-IN")}
        </strong>
      </div>
    </section>
  );
}

// ==========================================
// LANDING PAGE
// ==========================================

export default function Landing({ logo }) {
  return (
    <div className="px-site" id="top">

      {/* NAVIGATION */}

      <header className="px-nav px-wrap">

        <a href="/" aria-label="PocketFlow home">
          {logo}
        </a>

        <nav>
          <a href="#features">Features</a>
          <a href="#premium">Premium</a>
          <a href="#faq">FAQ</a>
        </nav>

        <div className="px-actions">

          <a
            className="px-btn px-primary"
            href="/signup"
          >
            Get started
          </a>

          <a
            className="px-btn"
            href="/login"
          >
            Log in
          </a>

          <ThemeButton />

        </div>
      </header>

      <main className="px-wrap">

        {/* HERO SECTION */}

        <section className="px-hero">

          <div>
            <div className="px-label">
              Personal expense tracker
            </div>

            <h1>
              Small spends.
              <br />
              <em>Big picture.</em>
            </h1>

            <p>
              From a ₹20 chai to a weekend trip,
              track what you spend and see where
              your money goes.
            </p>

            <div className="px-actions">

              <a
                className="px-btn px-primary"
                href="/signup"
              >
                Start for free
                <ArrowRight size={18} />
              </a>

              <a
                className="px-btn"
                href="#features"
              >
                Explore features
                <ArrowDown size={16} />
              </a>

            </div>
          </div>

          <SampleWeek />

        </section>

        {/* FEATURES */}

        <section
          id="features"
          className="px-features"
        >
          <div className="px-label">
            Everyday tools
          </div>

          <h2>
            One place for every purchase.
          </h2>

          <div className="px-grid">

            {features.map(([Icon, title, text]) => (
              <article key={title}>

                <Icon />

                <h3>{title}</h3>

                <p>{text}</p>

              </article>
            ))}

          </div>
        </section>

        {/* PREMIUM SECTION */}

        <section
          id="premium"
          className="px-premium"
        >
          <div className="px-label">
            <Crown size={18} />
            PocketFlow Premium
          </div>

          <h2>
            See where you stand.
          </h2>

          <p>
            Compare all-time spending totals on
            the members’ leaderboard. Find your
            own rank at a glance.
          </p>

          <a
            className="px-btn"
            href="/signup"
          >
            Sign up to upgrade
            <ArrowRight size={17} />
          </a>
        </section>

        {/* FAQ */}

        <section
          className="px-faq"
          id="faq"
        >
          <h2>Common questions</h2>

          <div>
            {faq.map(([question, answer]) => (
              <details key={question}>

                <summary>
                  {question}
                  <Plus size={19} />
                </summary>

                <p>{answer}</p>

              </details>
            ))}
          </div>
        </section>

      </main>

      {/* FOOTER */}

      <footer className="px-wrap px-line">

        <small>
          © {new Date().getFullYear()} PocketFlow
          {" · "}Nikhilesh Ande
        </small>

        <a href="#top">
          Back to top ↑
        </a>

      </footer>

    </div>
  );
}