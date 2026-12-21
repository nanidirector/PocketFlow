import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  Briefcase,
  Bus,
  ChevronDown,
  Clapperboard,
  Fuel,
  Gift,
  HeartPulse,
  Landmark,
  ListFilter,
  Percent,
  ReceiptText,
  RotateCcw,
  ShoppingBag,
  Store,
  Trash2,
  TrendingUp,
  Trophy,
  Utensils,
  Wallet
} from "lucide-react";

const icons = {
  Food: Utensils,
  Petrol: Fuel,
  Travel: Bus,
  Shopping: ShoppingBag,
  Bills: ReceiptText,
  Health: HeartPulse,
  Entertainment: Clapperboard,
  Salary: Landmark,
  Freelance: Briefcase,
  Business: Store,
  Interest: Percent,
  Bonus: Trophy,
  Gift,
  Refund: RotateCcw,
  Investment: TrendingUp,
  Income: Wallet,
  Other: Wallet
};

const dateFormat = new Intl.DateTimeFormat(
  "en-IN",
  {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric"
  }
);

function groupByDay(rows, today) {
  const currentDay = dateFormat.format(today);

  const yesterday = dateFormat.format(
    today.getTime() - 86400000
  );

  const groups = new Map();

  for (const row of rows) {
    const date = dateFormat.format(
      new Date(row.createdAt)
    );

    const label =
      date === currentDay
        ? "Today"
        : date === yesterday
          ? "Yesterday"
          : date;

    if (!groups.has(label)) {
      groups.set(label, []);
    }

    groups.get(label).push(row);
  }

  return Array.from(groups);
}

function ConfirmDelete({
  row,
  money,
  busy,
  onDelete,
  onCancel
}) {
  const dialog = useRef(null);

  const pending = useRef(false);

  const [error, setError] = useState("");

  useEffect(() => {
    const node = dialog.current;

    node.showModal();

    return () => node.close();
  }, []);

  async function confirm() {
    if (busy || pending.current) return;

    pending.current = true;

    setError("");

    try {
      await onDelete(row.id);

      onCancel();
    } catch (err) {
      setError(
        err.message ||
          "Could not delete this transaction."
      );
    } finally {
      pending.current = false;
    }
  }

  return (
    <dialog
      ref={dialog}
      className="pf-dialog"
      aria-labelledby="delete-title"
      aria-describedby="delete-text"
      onCancel={event => {
        event.preventDefault();

        if (!busy && !pending.current) {
          onCancel();
        }
      }}
    >
      <h2 id="delete-title">
        Delete transaction?
      </h2>

      <p id="delete-text">
        Remove{" "}
        <strong>
          {row.description}
        </strong>
        {" "}for{" "}
        <strong>
          {money(row.amount)}
        </strong>
        ? This cannot be undone.
      </p>

      {error && (
        <p
          className="pf-error"
          role="alert"
        >
          {error}
        </p>
      )}

      <div>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={confirm}
          disabled={busy}
        >
          {busy ? "Deleting…" : "Delete"}
        </button>
      </div>
    </dialog>
  );
}

export default function ExpenseHistory({
  expenses = [],
  categories = [],
  filter = "",
  setFilter,
  onDelete,
  busy = false,
  money,
  today = new Date()
}) {
  const [selected, setSelected] = useState(null);

  const groups = groupByDay(
    expenses,
    today
  );

  return (
    <section
      className="pf-card pf-history"
      aria-labelledby="history-title"
    >
      <div className="pf-history-head">
        <h2 id="history-title">
          Transaction history
        </h2>

        <div className="pf-select pf-filter">
          <ListFilter
            size={16}
            aria-hidden="true"
          />

          <select
            aria-label="Filter by category"
            value={filter}
            disabled={busy}
            onChange={event =>
              setFilter(event.target.value)
            }
          >
            <option value="">
              All categories
            </option>

            {categories.map(name => (
              <option
                key={name}
                value={name}
              >
                {name}
              </option>
            ))}
          </select>

          <ChevronDown
            size={15}
            aria-hidden="true"
          />
        </div>
      </div>

      {groups.length === 0 && (
        <div className="pf-empty">
          <ReceiptText
            size={30}
            aria-hidden="true"
          />

          <strong>
            {filter
              ? `No transactions in ${filter}`
              : "No transactions yet"}
          </strong>

          {filter ? (
            <button
              type="button"
              onClick={() => setFilter("")}
            >
              Show all categories
            </button>
          ) : (
            <p>
              Add your first income or expense
              to see it here.
            </p>
          )}
        </div>
      )}

      {groups.map(([day, rows]) => (
        <div
          key={day}
          className="pf-day"
        >
          <h3>{day}</h3>

          <ul>
            {rows.map(row => {
              const Icon =
                icons[row.category] || Wallet;

              const income =
                row.type === "income";

              const type = income
                ? "income"
                : "expense";

              const amount = money(row.amount);

              return (
                <li key={row.id}>
                  <span
                    className="pf-icon"
                    data-category={row.category}
                  >
                    <Icon
                      size={19}
                      aria-hidden="true"
                    />
                  </span>

                  <div className="pf-details">
                    <div>
                      <strong>
                        {row.description}
                      </strong>

                      {row.note && (
                        <p className="pf-row-note">
                          {row.note}
                        </p>
                      )}
                    </div>

                    <small>
                      {row.category}
                    </small>
                  </div>

                  <strong
                    className={`pf-value tx-${type}`}
                    aria-label={`${type} ${amount}`}
                  >
                    {income ? "+" : "−"}
                    {amount}
                  </strong>

                  <button
                    type="button"
                    className="pf-trash"
                    aria-label={`Delete ${row.description}`}
                    title="Delete transaction"
                    disabled={busy}
                    onClick={() => setSelected(row)}
                  >
                    <Trash2
                      size={17}
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {selected && (
        <ConfirmDelete
          row={selected}
          onCancel={() => setSelected(null)}
          onDelete={onDelete}
          busy={busy}
          money={money}
        />
      )}
    </section>
  );
}