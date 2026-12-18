import {
  useEffect,
  useState,
} from "react";

import {
  ArrowLeft,
  Crown,
  RefreshCw,
  Trophy,
} from "lucide-react";

import {
  api,
  getToken,
} from "./api.js";

import { ThemeButton } from "./Landing.jsx";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

// ==========================================
// DASHBOARD PREMIUM BUTTON
// ==========================================

export default function Leaderboard() {
  return (
    <div className="pf-perks">

      <h2 className="pf-member">
        <Crown size={17} />

        You are a premium user now
      </h2>

      <a
        className="pf-buy"
        href="/leaderboard"
      >
        <Trophy size={17} />

        Show Leaderboard
      </a>

    </div>
  );
}

// ==========================================
// SEPARATE LEADERBOARD PAGE
// ==========================================

export function LeaderboardPage({
  logo,
  onExit,
}) {
  const [rows, setRows] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [version, setVersion] = useState(0);

  const [search, setSearch] = useState("");

  // Fetch leaderboard data

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    const token = getToken();

    async function load() {
      setLoading(true);
      setError("");
      setRows([]);

      try {
        const data = await api(
          "/premium/leaderboard",
          { signal }
        );

        if (signal.aborted) return;

        if (getToken() !== token) {
          return onExit();
        }

        if (!Array.isArray(data?.leaderboard)) {
          throw new Error("Invalid rankings.");
        }

        setRows(data.leaderboard);

      } catch (err) {
        if (signal.aborted) return;

        if (err.status === 401) {
          return onExit();
        }

        setError(
          err.status === 403
            ? "Premium membership required."
            : err.message
        );

      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => controller.abort();

  }, [version, onExit]);

  // Find the logged-in user's ranking

  const me = rows.find(row => row.isYou);

  // Search without changing original ranks

  const matches = rows.filter(row =>
    row.name.toLowerCase().includes(
      search.trim().toLowerCase()
    )
  );

  return (
    <div className="px-site">

      {/* NAVBAR */}

      <header className="px-nav px-wrap">

        <a
          href="/dashboard"
          aria-label="PocketFlow dashboard"
        >
          {logo}
        </a>

        <div className="px-actions">

          <a
            href="/dashboard"
            className="px-btn"
          >
            <ArrowLeft size={16} />
            Dashboard
          </a>

          <ThemeButton />

        </div>

      </header>

      <main className="px-wrap px-rank">

        {/* LEADERBOARD BANNER */}

        <div className="px-sky">

          <div className="px-label">
            <Trophy size={17} />
            Premium
          </div>

          <h1>
            Spending leaderboard
          </h1>

          {me && (
            <div>
              Your rank <b>#{me.rank}</b>
              {" · "}
              {money.format(me.totalExpense)} spent
            </div>
          )}

        </div>

        {/* SEARCH AND REFRESH */}

        <div className="px-line">

          <input
            type="search"
            placeholder="Find a member"
            aria-label="Find a member"
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
          />

          <button
            className="px-btn"
            type="button"
            disabled={loading}
            onClick={() =>
              setVersion(previous => previous + 1)
            }
          >
            <RefreshCw size={16} />

            Refresh
          </button>

        </div>

        {/* LOADING */}

        {loading && (
          <p role="status">
            Loading rankings…
          </p>
        )}

        {/* ERROR */}

        {error && (
          <p role="alert">
            {error}
          </p>
        )}

        {/* EMPTY RESULTS */}

        {!loading && !error && !matches.length && (
          <p>No results found.</p>
        )}

        {/* LEADERBOARD TABLE */}

        {matches.length > 0 && (
          <table
            aria-label="All-time spending, highest first"
          >
            <thead>
              <tr>
                <th>Rank</th>
                <th>Member</th>
                <th>All-time spend</th>
              </tr>
            </thead>

            <tbody>

              {matches.map((row, index) => (

                <tr
                  key={index}
                  className={
                    row.isYou ? "px-me" : ""
                  }
                >

                  <td>
                    #{row.rank}
                  </td>

                  <td>
                    {row.name}

                    {row.isYou && " (You)"}
                  </td>

                  <td>
                    {money.format(row.totalExpense)}
                  </td>

                </tr>

              ))}

            </tbody>
          </table>
        )}

      </main>

    </div>
  );
}