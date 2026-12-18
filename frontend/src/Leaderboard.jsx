import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Crown,
  Trophy,
  RefreshCw,
  X,
} from "lucide-react";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

export default function Leaderboard({ request }) {
  const dialog = useRef(null);
  const active = useRef(null);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Cancel pending requests when the component unmounts.
  useEffect(() => {
    return () => {
      active.current?.abort();
    };
  }, []);

  // Fetch leaderboard from the backend.
  async function load() {
    active.current?.abort();

    const controller = new AbortController();

    active.current = controller;

    const { signal } = controller;

    setLoading(true);
    setRows([]);
    setError("");

    try {
      const data = await request(
        "/premium/leaderboard",
        { signal }
      );

      if (!Array.isArray(data?.leaderboard)) {
        throw new Error(
          "Unexpected leaderboard response."
        );
      }

      if (!signal.aborted) {
        setRows(data.leaderboard);
      }

    } catch (err) {
      if (!signal.aborted) {
        setError(
          err.message ||
          "Could not load the leaderboard."
        );
      }

    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }

  // Open the leaderboard popup.
  function openBoard() {
    dialog.current.showModal();
    load();
  }

  return (
    <>
      {/* Premium membership section */}

      <div className="pf-perks">

        <h2 className="pf-member">
          <Crown
            size={17}
            aria-hidden="true"
          />

          You are a premium user now
        </h2>

        <button
          type="button"
          className="pf-buy"
          onClick={openBoard}
          aria-haspopup="dialog"
        >
          <Trophy
            size={17}
            aria-hidden="true"
          />

          Show Leaderboard
        </button>

      </div>

      {/* Leaderboard popup */}

      <dialog
        ref={dialog}
        className="pf-board"
        aria-labelledby="pf-board-title"
        onClose={() => active.current?.abort()}
      >

        {/* Header */}

        <div className="pf-board-head">

          <div>
            <h2 id="pf-board-title">
              Spending leaderboard
            </h2>

            <small>
              All-time expenses in INR
            </small>
          </div>

          <button
            type="button"
            aria-label="Close leaderboard"
            onClick={() => dialog.current.close()}
          >
            <X
              size={20}
              aria-hidden="true"
            />
          </button>

        </div>

        {/* Loading state */}

        {loading && (
          <p role="status">
            Loading rankings…
          </p>
        )}

        {/* Error state */}

        {error && (
          <p role="alert">
            {error}
          </p>
        )}

        {/* Empty state */}

        {!loading && !error && rows.length === 0 && (
          <p>No rankings yet.</p>
        )}

        {/* Leaderboard table */}

        {rows.length > 0 && (

          <table aria-label="Users ranked by total spending">

            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Name</th>
                <th scope="col">Total spent</th>
              </tr>
            </thead>

            <tbody>

              {rows.map((row, index) => (

                <tr
                  key={index}
                  className={
                    row.isYou ? "pf-you" : ""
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

        {/* Refresh button */}

        <button
          type="button"
          className="pf-resume"
          disabled={loading}
          onClick={load}
        >
          <RefreshCw
            size={15}
            aria-hidden="true"
          />

          Refresh rankings
        </button>

      </dialog>
    </>
  );
}