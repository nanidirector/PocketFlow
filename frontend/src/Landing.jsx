import { useState } from "react";

import {
  ArrowRight,
  ArrowUpRight,
  Moon,
  Sun,
  Sparkles,
  Crown,
  Plus,
  Utensils,
  Train,
  Coffee,
  ShoppingBag,
  Film,
  Fuel,
  Bike
} from "lucide-react";

import "./welcome.css";

const week = [
  ["Mon", "Metro pass", 480, Train, "Travel"],
  ["Tue", "Iced coffee", 210, Coffee, "Food"],
  ["Wed", "Groceries", 860, ShoppingBag, "Shopping"],
  ["Thu", "Lunch at Domino’s", 390, Utensils, "Food"],
  ["Fri", "Petrol refill", 640, Fuel, "Petrol"],
  ["Sat", "Movie tickets", 1120, Film, "Entertainment"],
  ["Sun", "Bike rental", 580, Bike, "Travel"]
];

const faq = [
  [
    "Can I try PocketFlow for free?",
    "Yes. Create an account to log expenses, filter your history and check daily and monthly totals."
  ],
  [
    "How does automatic categorization work?",
    "Enter an amount and a short description. AI suggests a category before you save. If it looks wrong, try a more specific description."
  ],
  [
    "What do other members see?",
    "The premium leaderboard shows participating members’ names and spending totals. It doesn’t display individual purchases."
  ],
  [
    "What can I download?",
    "Premium members can export the transactions in a selected date range as a CSV file."
  ]
];

export function ThemeButton() {
  const root = document.documentElement;

  const [dark, setDark] = useState(() =>
    root.hasAttribute("data-night")
  );

  function toggle() {
    root.toggleAttribute("data-night", !dark);

    setDark(!dark);

    try {
      localStorage.setItem(
        "pf-theme",
        dark ? "light" : "dark"
      );
    } catch {
      return;
    }
  }

  return (
    <button
      type="button"
      className="px-btn px-theme"
      onClick={toggle}
      aria-label={dark ? "Use light mode" : "Use dark mode"}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

function Week() {
  const [selected, setSelected] = useState(5);

  const [hover, setHover] = useState(null);

  const active = hover ?? selected;

  const [
    day,
    title,
    amount,
    Icon,
    category
  ] = week[active];

  const total = week.reduce(
    (sum, row) => sum + row[2],
    0
  );

  const max = Math.max(
    ...week.map(row => row[2])
  );

  return (
    <section
      className="wf-sample"
      aria-label="Interactive sample week"
    >
      <div className="wf-sky">
        <span>Weekly spending</span>

        <strong>
          ₹{total.toLocaleString("en-IN")}
        </strong>

        <small>Sample data</small>
      </div>

      <div className="wf-caption">
        <b>Daily breakdown</b>
        <small>Choose a day</small>
      </div>

      <div
        className="wf-chart"
        onMouseLeave={() => setHover(null)}
      >
        {week.map(([label, , value], index) => (
          <button
            key={label}
            type="button"
            aria-pressed={index === selected}
            data-active={active === index}
            aria-label={label + ", ₹" + value}
            onMouseEnter={() => setHover(index)}
            onFocus={() => setHover(index)}
            onBlur={() => setHover(null)}
            onClick={() => {
              setSelected(index);
              setHover(null);
            }}
          >
            <i
              style={{
                height: (value / max) * 76 + "%"
              }}
            />

            {label}
          </button>
        ))}
      </div>

      <div
        className="wf-entry"
        aria-live="polite"
      >
        <Icon />

        <div>
          <b>{title}</b>
          <small>{day} · {category}</small>
        </div>

        <strong>
          ₹{amount.toLocaleString("en-IN")}
        </strong>
      </div>
    </section>
  );
}

function Examples() {
  const [index, setIndex] = useState(3);

  const [
    ,
    title,
    amount,
    Icon,
    category
  ] = week[index];

  return (
    <section
      className="wf-section"
      id="features"
    >
      <div>
        <span className="wf-tag">
          <Sparkles size={16} />
          AI categories
        </span>

        <h2>Just say what you bought.</h2>

        <p>
          PocketFlow reads your description and suggests
          a category before you save. Try a sample purchase.
        </p>
      </div>

      <div className="wf-examples">
        {[3, 0, 5].map(i => (
          <button
            key={i}
            type="button"
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            {week[i][1]}
          </button>
        ))}

        <div
          className="wf-entry"
          aria-live="polite"
        >
          <Icon />

          <div>
            <b>{title}</b>

            <small>
              ₹{amount.toLocaleString("en-IN")}
            </small>
          </div>

          <strong>{category}</strong>
        </div>
      </div>
    </section>
  );
}

export default function Landing({ logo }) {
  return (
    <div className="wf" id="top">
      <header className="wf-row wf-wrap">
        <a
          href="/"
          aria-label="PocketFlow home"
        >
          {logo}
        </a>

        <nav aria-label="Explore">
          <a href="#features">Features</a>
          <a href="#premium">Premium</a>
          <a href="#faq">FAQ</a>
        </nav>

        <div className="wf-actions">
          <a
            className="wf-cta"
            href="/signup"
          >
            Get started
          </a>

          <a href="/login">
            Log in
          </a>

          <ThemeButton />
        </div>
      </header>

      <main className="wf-wrap">
        <section className="wf-hero">
          <div>
            <span className="wf-tag">
              <Sparkles size={16} />
              AI expense tracker
            </span>

            <h1>
              Small spends.
              <br />
              <em>Big picture.</em>
            </h1>

            <p>
              From a ₹20 chai to a weekend away, log each
              purchase in a few words. PocketFlow sorts
              it for you.
            </p>

            <div className="wf-actions">
              <a
                className="wf-cta"
                href="/signup"
              >
                Start for free
                <ArrowRight size={18} />
              </a>

              <a href="#features">
                Try a sample
                <ArrowUpRight size={17} />
              </a>
            </div>
          </div>

          <Week />
        </section>

        <Examples />

        <section
          className="wf-premium"
          id="premium"
        >
          <span className="wf-tag">
            <Crown size={17} />
            PocketFlow Premium
          </span>

          <h2>Look beyond today.</h2>

          <p>
            Compare income and expenses by day, week
            or month. Download a CSV or see where you
            stand on the members’ leaderboard.
          </p>

          <a
            className="wf-cta"
            href="/signup"
          >
            Sign up to upgrade
            <ArrowRight size={17} />
          </a>
        </section>

        <section
          className="wf-section"
          id="faq"
        >
          <h2>Common questions</h2>

          <div>
            {faq.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <Plus size={18} />
                </summary>

                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="wf-row wf-wrap">
        <span>
          © {new Date().getFullYear()} PocketFlow
        </span>

        <a href="#top">
          Back to top ↑
        </a>
      </footer>
    </div>
  );
}