import { useEffect, useRef, useState } from "react";

import {
  Bus,
  ChevronDown,
  Clapperboard,
  Fuel,
  HeartPulse,
  Landmark,
  ListFilter,
  ReceiptText,
  ShoppingBag,
  Trash2,
  Utensils,
  Wallet,
} from "lucide-react";

// =========================================
// CATEGORY ICONS
// =========================================

const icons = {
  Food: Utensils,
  Petrol: Fuel,
  Travel: Bus,
  Shopping: ShoppingBag,
  Bills: ReceiptText,
  Health: HeartPulse,
  Entertainment: Clapperboard,
  Salary: Landmark,
  Other: Wallet,
};

// =========================================
// GROUP EXPENSES BY DATE
// =========================================

function groupByDay(rows, today) {
  const yesterday = new Date(today);

  yesterday.setDate(today.getDate() - 1);

  const groups = new Map();

  for (const row of rows) {
    const date = new Date(row.createdAt);

    let label = date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    // Check today's expenses
    if (
      date.toDateString() === today.toDateString()
    ) {
      label = "Today";
    }

    // Check yesterday's expenses
    if (
      date.toDateString() === yesterday.toDateString()
    ) {
      label = "Yesterday";
    }

    // Create a new group if required
    if (!groups.has(label)) {
      groups.set(label, []);
    }

    // Add expense to its date group
    groups.get(label).push(row);
  }

  return [...groups];
}

// =========================================
// DELETE CONFIRMATION COMPONENT
// =========================================

function ConfirmDelete({
  row,
  onCancel,
  onDelete,
  busy,
  money,
}) {
  const dialog = useRef(null);

  const [error, setError] = useState("");

  // Open confirmation dialog
  useEffect(() => {
    const node = dialog.current;

    node.showModal();

    return () => node.close();
  }, []);

  // Handle expense deletion
  async function confirm() {
    if (busy) return;

    setError("");

    try {
      await onDelete(row.id);

      onCancel();
    } catch (err) {
      setError(
        err.message || "Unable to delete expense."
      );
    }
  }

  return (
    <dialog
      ref={dialog}
      className="pf-dialog"
      aria-labelledby="delete-title"
      aria-describedby="delete-text"
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) {
          onCancel();
        }
      }}
    >
      <h2 id="delete-title">
        Delete expense?
      </h2>

      <p id="delete-text">
        Remove{" "}
        <strong>{row.description}</strong>
        {" "}for{" "}
        <strong>{money(row.amount)}</strong>?
        {" "}This cannot be undone.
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
          {busy ? "Deleting..." : "Delete"}
        </button>
      </div>
    </dialog>
  );
}

// =========================================
// MAIN EXPENSE HISTORY COMPONENT
// =========================================

export default function ExpenseHistory({
  expenses,
  categories,
  filter,
  setFilter,
  onDelete,
  busy,
  money,
  today,
}) {
  const [selected, setSelected] = useState(null);

  // Filter expenses by selected category
  const visible = filter
    ? expenses.filter(
        (row) => row.category === filter
      )
    : expenses;

  // Group filtered expenses by date
  const groups = groupByDay(visible, today);

  return (
    <section
      className="pf-card pf-history"
      aria-labelledby="history-title"
    >
      {/* Expense history heading */}

      <div className="pf-history-head">
        <h2 id="history-title">
          Expense history
        </h2>

        {/* Category filter */}

        <div className="pf-select pf-filter">
          <ListFilter
            size={16}
            aria-hidden="true"
          />

          <select
            aria-label="Filter by category"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
            }}
          >
            <option value="">
              All categories
            </option>

            {categories.map((name) => (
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

      {/* Empty expense state */}

      {visible.length === 0 && (
        <div className="pf-empty">
          <ReceiptText
            size={30}
            aria-hidden="true"
          />

          <strong>
            {filter
              ? `No expenses in ${filter}`
              : "No expenses yet"}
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
              Add your first expense to see it here.
            </p>
          )}
        </div>
      )}

      {/* Display expenses grouped by date */}

      {groups.map(([day, rows]) => (
        <div
          key={day}
          className="pf-day"
        >
          <h3>{day}</h3>

          <ul>
            {rows.map((row) => {
              const Icon =
                icons[row.category] || Wallet;

              return (
                <li key={row.id}>

                  {/* Category icon */}

                  <span
                    className="pf-icon"
                    data-category={row.category}
                  >
                    <Icon
                      size={19}
                      aria-hidden="true"
                    />
                  </span>

                  {/* Expense description */}

                  <div className="pf-details">
                    <strong>
                      {row.description}
                    </strong>

                    <small>
                      {row.category}
                    </small>
                  </div>

                  {/* Expense amount */}

                  <strong className="pf-value">
                    {money(row.amount)}
                  </strong>

                  {/* Delete button */}

                  <button
                    type="button"
                    className="pf-trash"
                    aria-label={
                      "Delete " + row.description
                    }
                    title="Delete expense"
                    onClick={() => setSelected(row)}
                    disabled={busy}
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

      {/* Delete confirmation popup */}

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