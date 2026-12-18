import { useEffect, useState } from "react";

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Crown,
  RefreshCw,
  Search,
  Trophy,
} from "lucide-react";

import { api, getToken } from "./api.js";
import { ThemeButton } from "./Landing.jsx";

import "./Leaderboard.css";

// Indian currency formatting

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

// Dashboard premium button

export default function Leaderboard() {
  return (
    <div className="pf-perks">
      <h2 className="pf-member">
        <Crown size={17} />
        You are a premium user now
      </h2>

      <a className="pf-buy" href="/leaderboard">
        <Trophy size={17} />
        Show Leaderboard
      </a>
    </div>
  );
}

// Main leaderboard page

export function LeaderboardPage({ logo, onExit }) {
  const [search, setSearch] = useState("");

  const [cursors, setCursors] = useState([""]);

  const [data, setData] = useState(null);

  const [error, setError] = useState("");

  const loading = !data && !error;

  // Pagination

  function navigate(next) {
    setData(null);
    setError("");
    setCursors(next);
  }

  // Reset search and pagination

  function reset(value) {
    setSearch(value);
    navigate([""]);
  }

  // Fetch leaderboard from backend

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    const token = getToken();

    const after = cursors.at(-1);

    async function loadLeaderboard() {
      try {
        const params = new URLSearchParams({
          q: search.trim(),
          after,
        });

        const result = await api(
          "/premium/leaderboard?" + params,
          { signal }
        );

        if (signal.aborted) return;

        if (getToken() !== token) {
          return onExit();
        }

        if (!Array.isArray(result?.leaderboard)) {
          throw new Error(
            "Invalid leaderboard response."
          );
        }

        setData(result);
      } catch (err) {
        if (signal.aborted) return;

        if (err.status === 401) {
          return onExit();
        }

        if (err.status === 403) {
          return window.location.replace("/dashboard");
        }

        setError(
          err.message || "Could not load members."
        );
      }
    }

    const timer = setTimeout(
      loadLeaderboard,
      search && !after ? 300 : 0
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, cursors, onExit]);

  return (
    <div className="lb">

      {/* Navigation */}

      <header className="lb-nav">
        <a href="/dashboard">
          {logo}
        </a>

        <a
          className="lb-back"
          href="/dashboard"
        >
          <ArrowLeft size={17} />
          Dashboard
        </a>

        <ThemeButton />
      </header>

      <main>

        {/* Existing sunset heading */}

        <h1>Leaderboard</h1>

        <p className="lb-sub">
          Premium · All-time spending
        </p>

        {/* Leaderboard container */}

        <section
          className="lb-panel"
          aria-label="Premium standings"
        >

          {/* Search and refresh */}

          <div className="lb-tools">
            <label>
              <Search size={19} />

              <input
                type="search"
                maxLength={100}
                value={search}
                placeholder="Find a member"
                aria-label="Find a member"
                onChange={(event) =>
                  reset(event.target.value)
                }
              />
            </label>

            <button
              type="button"
              title="Reset and refresh"
              aria-label="Reset and refresh rankings"
              disabled={loading}
              onClick={() => reset("")}
            >
              <RefreshCw size={19} />
            </button>
          </div>

          {/* Loading state */}

          {loading && (
            <p role="status">
              Loading members…
            </p>
          )}

          {/* Error state */}

          {error && (
            <p role="alert">
              {error}
            </p>
          )}

          {/* Empty results */}

          {data?.leaderboard.length === 0 && (
            <p role="status">
              No members found.
            </p>
          )}

          {/* Simple leaderboard rows */}

          {data?.leaderboard.length > 0 && (
            <ol
              aria-label="Members by total spending, highest first"
            >
              {data.leaderboard.map((row, index) => (
                <li
                  key={index}
                  className={row.isYou ? "lb-you" : ""}
                >
                  <b>{row.rank}</b>

                  <strong>{row.name}</strong>

                  <span>
                    {money.format(row.totalExpense)}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {/* Server-side pagination */}

          <nav aria-label="Leaderboard pages">
            <button
              type="button"
              disabled={
                loading || cursors.length === 1
              }
              onClick={() =>
                navigate(cursors.slice(0, -1))
              }
            >
              <ChevronLeft size={18} />
              Prev
            </button>

            <span aria-live="polite">
              Page {cursors.length}
            </span>

            <button
              type="button"
              disabled={!data?.nextCursor}
              onClick={() =>
                navigate([
                  ...cursors,
                  data.nextCursor,
                ])
              }
            >
              Next
              <ChevronRight size={18} />
            </button>
          </nav>
        </section>
      </main>
    </div>
  );
}