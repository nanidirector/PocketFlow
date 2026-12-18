import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CalendarDays,
  ChevronDown,
  LogOut,
  Plus,
  Wallet,
} from "lucide-react";

import { api } from "./api.js";

import ExpenseHistory from "./ExpenseHistory.jsx";

import "./expenses.css";

// =========================================
// CURRENCY FORMATTING
// =========================================

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

function money(amount) {
  return currency.format(Number(amount));
}

// =========================================
// DATE FORMATTING
// =========================================

const calendar = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

// =========================================
// CALCULATE TOTAL EXPENSES
// =========================================

function total(rows) {
  const paise = rows.reduce((sum, row) => {
    const [whole, fraction = ""] =
      String(row.amount).split(".");

    return (
      sum +
      Number(whole) * 100 +
      Number(fraction.padEnd(2, "0"))
    );
  }, 0);

  return money(paise / 100);
}

// =========================================
// EXPENSE SUMMARY COMPONENT
// =========================================

function Summary({ expenses, today }) {
  // Filter current month's expenses
  const month = expenses.filter((row) => {
    const date = new Date(row.createdAt);

    return (
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth()
    );
  });

  // Filter today's expenses
  const day = month.filter((row) => {
    const date = new Date(row.createdAt);

    return date.getDate() === today.getDate();
  });

  return (
    <section
      className="pf-summary"
      aria-label="Spending totals"
    >
      {/* Today's spending */}

      <div>
        <p>Spent today</p>

        <strong>{total(day)}</strong>

        <span>
          {day.length}{" "}
          {day.length === 1
            ? "expense"
            : "expenses"}
        </span>
      </div>

      {/* Monthly spending */}

      <div>
        <p>This month</p>

        <strong>{total(month)}</strong>

        <span>
          {month.length}{" "}
          {month.length === 1
            ? "expense"
            : "expenses"}
        </span>
      </div>
    </section>
  );
}

// =========================================
// ADD EXPENSE FORM COMPONENT
// =========================================

function ExpenseForm({
  categories,
  onSave,
  busy,
  saving,
}) {
  const [error, setError] = useState("");

  const amountInput = useRef(null);

  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    const form = event.currentTarget;

    // Collect form values
    const data = Object.fromEntries(
      new FormData(form)
    );

    // Validate description
    if (!data.description.trim()) {
      setError("Enter a valid description.");

      form.elements.description.focus();

      return;
    }

    setError("");

    try {
      // Send expense to backend
      await onSave(data);

      // Clear form after successful submission
      form.reset();

      amountInput.current?.focus();

    } catch (err) {
      setError(
        err.message || "Unable to add expense."
      );
    }
  }

  return (
    <form
      className="pf-card pf-form"
      onSubmit={submit}
      onInput={() => setError("")}
    >
      {/* Form heading */}

      <h2>
        <Wallet
          size={21}
          aria-hidden="true"
        />

        New expense
      </h2>

      {/* Amount input */}

      <label htmlFor="amount">
        Amount
      </label>

      <div className="pf-field pf-amount">
        <span aria-hidden="true">₹</span>

        <input
          ref={amountInput}
          name="amount"
          id="amount"
          type="number"
          min="0.01"
          max="999999999.99"
          step="0.01"
          inputMode="decimal"
          placeholder="0.00"
          readOnly={busy}
          required
        />

        <small>INR</small>
      </div>

      {/* Description input */}

      <label htmlFor="description">
        Description
      </label>

      <div className="pf-field">
        <input
          name="description"
          id="description"
          type="text"
          maxLength={160}
          placeholder="What did you spend on?"
          readOnly={busy}
          required
        />
      </div>

      {/* Category dropdown */}

      <label htmlFor="category">
        Category
      </label>

      <div className="pf-field pf-select">
        <select
          name="category"
          id="category"
          defaultValue=""
          disabled={busy}
          required
        >
          <option value="" disabled>
            Choose a category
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
          size={17}
          aria-hidden="true"
        />
      </div>

      {/* Form errors */}

      {error && (
        <p
          className="pf-error"
          role="alert"
        >
          {error}
        </p>
      )}

      {/* Submit button */}

      <button
        className="pf-add"
        type="submit"
        disabled={busy}
      >
        <Plus
          size={19}
          aria-hidden="true"
        />

        {saving
          ? "Saving..."
          : "Add expense"}
      </button>
    </form>
  );
}

// =========================================
// MAIN EXPENSE DASHBOARD
// =========================================

export default function Expenses({
  user,
  logo,
  onExit,
}) {
  // Expense data
  const [expenses, setExpenses] = useState([]);

  const [categories, setCategories] = useState([]);

  // Loading and request status
  const [status, setStatus] = useState("loading");

  const [action, setAction] = useState("");

  // Notifications and errors
  const [notice, setNotice] = useState("");

  const [error, setError] = useState("");

  // Category filter
  const [filter, setFilter] = useState("");

  // Current date
  const [today, setToday] = useState(
    () => new Date()
  );

  // Generate user initials
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  // =======================================
  // FETCH EXPENSES ON PAGE LOAD
  // =======================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchExpenses() {
      try {
        const data = await api("/expenses", {
          userId: user.id,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setExpenses(data.expenses);

        setCategories(data.categories);

        setStatus("ready");

      } catch (err) {
        if (controller.signal.aborted) return;

        // Handle expired sessions
        if (err.status === 401) {
          onExit();

          return;
        }

        setStatus("failed");

        setError(err.message);
      }
    }

    fetchExpenses();

    // Update date automatically
    const timer = setInterval(() => {
      setToday(new Date());
    }, 60000);

    // Verify session when returning to the tab
    async function checkAccount() {
      setToday(new Date());

      try {
        await api("/auth/me", {
          userId: user.id,
          signal: controller.signal,
        });

      } catch (err) {
        if (
          !controller.signal.aborted &&
          err.status === 401
        ) {
          onExit();
        }
      }
    }

    window.addEventListener(
      "focus",
      checkAccount
    );

    // Cleanup
    return () => {
      controller.abort();

      clearInterval(timer);

      window.removeEventListener(
        "focus",
        checkAccount
      );
    };
  }, [user.id, onExit]);

  // =======================================
  // SUCCESS NOTIFICATION TIMER
  // =======================================

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 2700);

    return () => clearTimeout(timer);

  }, [notice]);

  // =======================================
  // ADD EXPENSE API
  // =======================================

  async function save(body) {
    setAction("save");

    setError("");

    setNotice("");

    try {
      const data = await api("/expenses", {
        method: "POST",
        body,
        userId: user.id,
      });

      const expense = data.expense;

      // Update current date
      setToday(new Date());

      // Add new expense to the beginning
      setExpenses((previous) => [
        expense,
        ...previous,
      ]);

      // Reset category filter
      setFilter("");

      // Show success notification
      setNotice(
        `${money(expense.amount)} added successfully.`
      );

    } catch (err) {
      if (err.status === 401) {
        onExit();
      }

      throw err;

    } finally {
      setAction("");
    }
  }

  // =======================================
  // DELETE EXPENSE API
  // =======================================

  async function remove(id) {
    setAction("delete");

    setNotice("");

    try {
      await api(`/expenses/${id}`, {
        method: "DELETE",
        userId: user.id,
      });

      // Remove deleted expense from state
      setExpenses((previous) =>
        previous.filter(
          (expense) => expense.id !== id
        )
      );

      setNotice("Expense deleted successfully.");

    } catch (err) {
      if (err.status === 401) {
        onExit();

        return;
      }

      // Handle an already deleted expense
      if (
        err.status === 404 &&
        err.message === "Expense not found."
      ) {
        setExpenses((previous) =>
          previous.filter(
            (expense) => expense.id !== id
          )
        );

        setNotice(
          "This expense was already removed."
        );

        return;
      }

      throw err;

    } finally {
      setAction("");
    }
  }

  // =======================================
  // LOGOUT API
  // =======================================

  async function logout() {
    setAction("logout");

    setError("");

    try {
      await api("/auth/logout", {
        method: "POST",
        body: {},
      });

      onExit();

    } catch (err) {
      setError(
        "Could not log out. " + err.message
      );

      setAction("");
    }
  }

  // =======================================
  // DASHBOARD USER INTERFACE
  // =======================================

  return (
    <div className="pf-ledger">

      {/* Navigation bar */}

      <header className="pf-bar">
        <div className="pf-wrap">

          {/* PocketFlow logo */}

          {logo}

          {/* User profile */}

          <span
            className="pf-avatar"
            aria-hidden="true"
          >
            {initials}
          </span>

          <span className="pf-name">
            {user.name}
          </span>

          {/* Logout button */}

          <button
            type="button"
            onClick={logout}
            disabled={Boolean(action)}
          >
            <LogOut
              size={16}
              aria-hidden="true"
            />

            {action === "logout"
              ? "Logging out..."
              : "Log out"}
          </button>

        </div>
      </header>

      {/* Main dashboard */}

      <main className="pf-wrap">

        {/* Page heading */}

        <div className="pf-heading">
          <h1>Daily expenses</h1>

          <p>
            <CalendarDays
              size={16}
              aria-hidden="true"
            />

            {calendar.format(today)}
          </p>
        </div>

        {/* General error messages */}

        {error && (
          <p
            className="pf-error"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* Loading state */}

        {status === "loading" && (
          <p role="status">
            Loading your expenses...
          </p>
        )}

        {/* Failed request state */}

        {status === "failed" && (
          <button
            type="button"
            className="pf-retry"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        )}

        {/* Successfully loaded dashboard */}

        {status === "ready" && (
          <>
            {/* Spending summary */}

            <Summary
              expenses={expenses}
              today={today}
            />

            {/* Dashboard grid */}

            <div className="pf-grid">

              {/* Left side - Expense form */}

              <ExpenseForm
                categories={categories}
                onSave={save}
                busy={Boolean(action)}
                saving={action === "save"}
              />

              {/* Right side - Expense history */}

              <ExpenseHistory
                expenses={expenses}
                categories={categories}
                filter={filter}
                setFilter={setFilter}
                onDelete={remove}
                busy={Boolean(action)}
                money={money}
                today={today}
              />

            </div>
          </>
        )}
      </main>

      {/* Success notification */}

      {notice && (
        <div
          className="pf-toast"
          role="status"
        >
          {notice}
        </div>
      )}

    </div>
  );
}