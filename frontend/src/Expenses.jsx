import { useEffect, useState } from "react";

import {
  CalendarDays,
  ChevronDown,
  LogOut,
  Plus,
  Wallet,
} from "lucide-react";

import {
  api,
  getToken,
  clearToken,
} from "./api.js";

import ExpenseHistory from "./ExpenseHistory.jsx";

import "./expenses.css";

// =========================================
// CURRENCY FORMATTER
// =========================================

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

// =========================================
// DATE FORMATTER
// =========================================

const calendar = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function money(amount) {
  return currency.format(Number(amount));
}

// =========================================
// EXPENSE SUMMARY
// =========================================

function Summary({ expenses, today }) {

  const month = expenses.filter((row) => {
    const date = new Date(row.createdAt);

    return (
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth()
    );
  });

  const day = month.filter(
    (row) =>
      new Date(row.createdAt).getDate() ===
      today.getDate()
  );

  function card(label, rows) {

    // Calculate using integer paise
    // to avoid floating-point addition errors

    const paise = rows.reduce(
      (sum, row) =>
        sum + Math.round(Number(row.amount) * 100),
      0
    );

    return (
      <div>
        <p>{label}</p>

        <strong>
          {money(paise / 100)}
        </strong>

        <span>
          {rows.length}{" "}
          {rows.length === 1
            ? "expense"
            : "expenses"}
        </span>
      </div>
    );
  }

  return (
    <section
      className="pf-summary"
      aria-label="Spending totals"
    >
      {card("Spent today", day)}
      {card("This month", month)}
    </section>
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

  // =========================================
  // STATE MANAGEMENT
  // =========================================

  const [expenses, setExpenses] = useState([]);

  const [categories, setCategories] = useState([]);

  const [status, setStatus] = useState("loading");

  const [action, setAction] = useState("");

  const [filter, setFilter] = useState("");

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const [today, setToday] = useState(
    () => new Date()
  );

  const [sessionToken] = useState(getToken);

  const busy = Boolean(action);

  // =========================================
  // USER PROFILE INITIALS
  // =========================================

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  // =========================================
  // FETCH AUTHENTICATED USER EXPENSES
  // =========================================

  useEffect(() => {

    const controller = new AbortController();

    const { signal } = controller;

    async function loadExpenses() {

      try {

        const data = await api("/expenses", {
          signal,
        });

        if (signal.aborted) return;

        // Validate backend response

        if (
          !Array.isArray(data?.expenses) ||
          !Array.isArray(data?.categories)
        ) {
          throw new Error(
            "The server returned an invalid expense list."
          );
        }

        setExpenses(data.expenses);

        setCategories(data.categories);

        setStatus("ready");

      } catch (err) {

        if (signal.aborted) return;

        // JWT expired or invalid

        if (err.status === 401) {
          return onExit();
        }

        setError(err.message);

        setStatus("failed");
      }
    }

    // =========================================
    // CHECK SESSION ACROSS BROWSER TABS
    // =========================================

    function checkSession() {

      if (getToken() === sessionToken) {
        return true;
      }

      window.location.reload();

      return false;
    }

    // =========================================
    // VERIFY ACCOUNT WHEN TAB IS REOPENED
    // =========================================

    async function checkAccount() {

      setToday(new Date());

      if (!checkSession()) return;

      try {

        const data = await api("/auth/me", {
          signal,
        });

        if (
          !signal.aborted &&
          data.user.id !== user.id
        ) {
          window.location.reload();
        }

      } catch (err) {

        if (
          !signal.aborted &&
          err.status === 401
        ) {
          onExit();
        }
      }
    }

    // Load expenses

    loadExpenses();

    // Update date every minute

    const timer = setInterval(() => {
      setToday(new Date());
    }, 60000);

    // Register browser event listeners

    window.addEventListener(
      "storage",
      checkSession
    );

    window.addEventListener(
      "focus",
      checkAccount
    );

    // Cleanup

    return () => {

      controller.abort();

      clearInterval(timer);

      window.removeEventListener(
        "storage",
        checkSession
      );

      window.removeEventListener(
        "focus",
        checkAccount
      );
    };

  }, [user.id, onExit, sessionToken]);

  // =========================================
  // AUTOMATIC SUCCESS MESSAGE REMOVAL
  // =========================================

  useEffect(() => {

    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 2700);

    return () => clearTimeout(timer);

  }, [notice]);

  // =========================================
  // ADD EXPENSE
  // =========================================

  async function addExpense(event) {

    event.preventDefault();

    if (busy) return;

    // Ensure the same account is logged in

    if (
      !sessionToken ||
      getToken() !== sessionToken
    ) {
      return onExit();
    }

    const form = event.currentTarget;

    const fields = new FormData(form);

    const amount = fields.get("amount").trim();

    const description = fields
      .get("description")
      .trim();

    const category = fields.get("category");

    // =========================================
    // VALIDATE AMOUNT
    // =========================================

    if (
      !/^\d{1,9}(\.\d{1,2})?$/.test(amount) ||
      Number(amount) <= 0
    ) {
      setError(
        "Enter a positive amount with up to two decimal places."
      );

      return;
    }

    // =========================================
    // VALIDATE DESCRIPTION
    // =========================================

    if (!description) {

      setError(
        "Enter a short description."
      );

      form.elements
        .namedItem("description")
        .focus();

      return;
    }

    setAction("save");

    setError("");

    setNotice("");

    try {

      // JWT is attached automatically by api.js
      // Backend determines the userId

      const { expense } = await api(
        "/expenses",
        {
          method: "POST",

          body: {
            amount,
            description,
            category,
          },
        }
      );

      if (!expense?.id) {

        throw new Error(
          "Could not confirm the save. Refresh before trying again."
        );
      }

      // Add new expense immediately to UI

      setExpenses((rows) => [
        expense,
        ...rows,
      ]);

      // Reset category filter

      setFilter("");

      // Update current date

      setToday(new Date());

      // Display success message

      setNotice(
        money(expense.amount) +
        " added to your expenses."
      );

      // Reset form

      form.reset();

      form.elements
        .namedItem("amount")
        .focus();

    } catch (err) {

      if (err.status === 401) {
        return onExit();
      }

      setError(err.message);

    } finally {

      setAction("");
    }
  }

  // =========================================
  // DELETE EXPENSE
  // =========================================

  async function deleteExpense(id) {

    if (busy) return;

    if (
      !sessionToken ||
      getToken() !== sessionToken
    ) {
      return onExit();
    }

    setAction("delete");

    setNotice("");

    try {

      // Backend verifies expense ownership

      await api(`/expenses/${id}`, {
        method: "DELETE",
      });

      // Remove deleted expense from UI

      setExpenses((rows) =>
        rows.filter((row) => row.id !== id)
      );

      setNotice(
        "Expense deleted."
      );

    } catch (err) {

      // Authentication expired

      if (err.status === 401) {
        return onExit();
      }

      // Display other errors in confirmation dialog

      if (err.status !== 404) {
        throw err;
      }

      // Expense no longer available

      setExpenses((rows) =>
        rows.filter((row) => row.id !== id)
      );

      setNotice(
        "This expense is no longer available."
      );

    } finally {

      setAction("");
    }
  }

  // =========================================
  // LOGOUT
  // =========================================

  async function logout() {

    if (busy) return;

    if (getToken() !== sessionToken) {
      return onExit();
    }

    setAction("logout");

    try {

      await api("/auth/logout", {
        method: "POST",
        body: {},
      });

    } catch {

      // Continue local logout even when
      // the backend is unavailable.

    } finally {

      // Remove the current JWT

      if (getToken() === sessionToken) {
        clearToken();
      }

      // Return to login page

      onExit();
    }
  }

  // =========================================
  // DASHBOARD USER INTERFACE
  // =========================================

  return (
    <div className="pf-ledger">

      {/* NAVIGATION BAR */}

      <header className="pf-bar">

        <div className="pf-wrap">

          {logo}

          <span
            className="pf-avatar"
            aria-hidden="true"
          >
            {initials}
          </span>

          <span className="pf-name">
            {user.name}
          </span>

          <button
            type="button"
            onClick={logout}
            disabled={busy}
          >
            <LogOut
              size={16}
              aria-hidden="true"
            />

            {action === "logout"
              ? "Logging out…"
              : "Log out"}

          </button>

        </div>

      </header>

      {/* MAIN CONTENT */}

      <main className="pf-wrap">

        {/* PAGE HEADING */}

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

        {/* LOADING STATE */}

        {status === "loading" && (

          <p role="status">
            Loading your expenses…
          </p>

        )}

        {/* ERROR STATE */}

        {status === "failed" && (

          <>

            <p
              className="pf-error"
              role="alert"
            >
              {error}
            </p>

            <button
              className="pf-retry"
              onClick={() =>
                window.location.reload()
              }
            >
              Try again
            </button>

          </>

        )}

        {/* DASHBOARD CONTENT */}

        {status === "ready" && (

          <>

            {/* SUMMARY CARD */}

            <Summary
              expenses={expenses}
              today={today}
            />

            <div className="pf-grid">

              {/* ADD EXPENSE FORM */}

              <form
                className="pf-card pf-form"
                onSubmit={addExpense}
                onInput={() => setError("")}
              >

                <h2>

                  <Wallet
                    size={21}
                    aria-hidden="true"
                  />

                  New expense

                </h2>

                {/* AMOUNT */}

                <label htmlFor="amount">
                  Amount
                </label>

                <div className="pf-field pf-amount">

                  <span aria-hidden="true">
                    ₹
                  </span>

                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    min="0.01"
                    max="999999999.99"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0.00"
                    required
                    readOnly={busy}
                  />

                  <small>INR</small>

                </div>

                {/* DESCRIPTION */}

                <label htmlFor="description">
                  Description
                </label>

                <div className="pf-field">

                  <input
                    id="description"
                    name="description"
                    type="text"
                    maxLength={160}
                    placeholder="What did you spend on?"
                    required
                    readOnly={busy}
                  />

                </div>

                {/* CATEGORY */}

                <label htmlFor="category">
                  Category
                </label>

                <div className="pf-field pf-select">

                  <select
                    id="category"
                    name="category"
                    defaultValue=""
                    required
                    disabled={busy}
                  >

                    <option
                      value=""
                      disabled
                    >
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

                {/* FORM ERROR */}

                {error && (

                  <p
                    className="pf-error"
                    role="alert"
                  >
                    {error}
                  </p>

                )}

                {/* ADD EXPENSE BUTTON */}

                <button
                  className="pf-add"
                  type="submit"
                  disabled={busy}
                >

                  <Plus
                    size={19}
                    aria-hidden="true"
                  />

                  {action === "save"
                    ? "Saving…"
                    : "Add expense"}

                </button>

              </form>

              {/* FULL WIDTH EXPENSE HISTORY */}

              <ExpenseHistory
                expenses={expenses}
                categories={categories}
                filter={filter}
                setFilter={setFilter}
                onDelete={deleteExpense}
                busy={busy}
                money={money}
                today={today}
              />

            </div>

          </>

        )}

      </main>

      {/* SUCCESS NOTIFICATION */}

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