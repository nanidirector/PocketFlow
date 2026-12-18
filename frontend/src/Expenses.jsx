import {
  useCallback,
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

import {
  api,
  getToken,
  clearToken,
} from "./api.js";

import ExpenseHistory from "./ExpenseHistory.jsx";

import "./expenses.css";

import PremiumButton, {
  clearCheckout,
} from "./PremiumButton.jsx";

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
// CALCULATE EXPENSE TOTAL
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

  return (

    <section
      className="pf-summary"
      aria-label="Spending totals"
    >

      {[
        ["Spent today", day],
        ["This month", month],
      ].map(([label, rows]) => (

        <div key={label}>

          <p>{label}</p>

          <strong>
            {total(rows)}
          </strong>

          <span>

            {rows.length}{" "}

            {rows.length === 1
              ? "expense"
              : "expenses"}

          </span>

        </div>

      ))}

    </section>

  );
}

// =========================================
// ADD EXPENSE FORM
// =========================================

function ExpenseForm({
  categories,
  onSave,
  busy,
  saving,
}) {

  const [error, setError] = useState("");

  const amountInput = useRef(null);

  // =========================================
  // HANDLE FORM SUBMISSION
  // =========================================

  async function submit(event) {

    event.preventDefault();

    if (busy) return;

    const form = event.currentTarget;

    const fields = new FormData(form);

    const amount = fields
      .get("amount")
      .trim();

    const description = fields
      .get("description")
      .trim();

    const category = fields.get("category");

    // Validate amount

    if (

      !/^\d{1,9}(\.\d{1,2})?$/.test(amount) ||

      Number(amount) <= 0

    ) {

      setError(
        "Enter a positive amount with up to two decimal places."
      );

      amountInput.current?.focus();

      return;

    }

    // Validate description

    if (!description) {

      setError(
        "Enter a short description."
      );

      form.elements
        .namedItem("description")
        .focus();

      return;

    }

    setError("");

    try {

      await onSave({

        amount,
        description,
        category,

      });

      form.reset();

      amountInput.current?.focus();

    } catch (err) {

      setError(err.message);

    }
  }

  // =========================================
  // EXPENSE FORM UI
  // =========================================

  return (

    <form
      className="pf-card pf-form"
      onSubmit={submit}
      onInput={() => setError("")}
    >

      <h2>

        <Wallet
          size={21}
          aria-hidden="true"
        />

        New expense

      </h2>

      {/* AMOUNT FIELD */}

      <label htmlFor="amount">
        Amount
      </label>

      <div className="pf-field pf-amount">

        <span aria-hidden="true">
          ₹
        </span>

        <input
          ref={amountInput}
          name="amount"
          id="amount"
          required
          type="number"
          min="0.01"
          step="0.01"
          max="999999999.99"
          inputMode="decimal"
          placeholder="0.00"
          readOnly={busy}
        />

        <small>INR</small>

      </div>

      {/* DESCRIPTION FIELD */}

      <label htmlFor="description">
        Description
      </label>

      <div className="pf-field">

        <input
          name="description"
          id="description"
          maxLength={160}
          required
          placeholder="What did you spend on?"
          readOnly={busy}
        />

      </div>

      {/* CATEGORY DROPDOWN */}

      <label htmlFor="category">
        Category
      </label>

      <div className="pf-field pf-select">

        <select
          name="category"
          id="category"
          defaultValue=""
          required
          disabled={busy}
        >

          <option value="" disabled>
            Choose a category
          </option>

          {categories.map((name) => (

            <option key={name}>
              {name}
            </option>

          ))}

        </select>

        <ChevronDown
          size={17}
          aria-hidden="true"
        />

      </div>

      {/* VALIDATION ERROR */}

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

        {saving
          ? "Saving…"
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

  // =========================================
  // STATE MANAGEMENT
  // =========================================

  const [expenses, setExpenses] = useState([]);

  const [categories, setCategories] = useState([]);

  const [status, setStatus] = useState("loading");

  const [action, setAction] = useState("");

  const [notice, setNotice] = useState("");

  const [error, setError] = useState("");

  const [filter, setFilter] = useState("");

  const [today, setToday] = useState(
    () => new Date()
  );

  // Premium membership state

  const [isPremium, setPremium] = useState(
    user.isPremium === true
  );

  // Current authenticated session

  const [sessionToken] = useState(getToken);

  const profileVersion = useRef(0);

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
  // AUTHENTICATED API REQUEST HANDLER
  // =========================================

  const request = useCallback(

    async (path, options = {}) => {

      // Ensure current account is unchanged

      if (
        !sessionToken ||
        getToken() !== sessionToken
      ) {

        onExit();

        throw new Error(
          "Your session changed. Please log in again."
        );

      }

      try {

        // api.js automatically attaches JWT

        const data = await api(path, options);

        if (getToken() !== sessionToken) {

          throw new Error(
            "Your account changed. Refresh the page."
          );

        }

        return data;

      } catch (err) {

        if (
          err.status === 401 &&
          !options.signal?.aborted
        ) {

          onExit();

        }

        throw err;

      }

    },

    [sessionToken, onExit]

  );

  // =========================================
  // ACTIVATE PREMIUM MEMBERSHIP
  // =========================================

  const activatePremium = useCallback(() => {

    // Ignore older profile requests that
    // started before payment succeeded.

    profileVersion.current += 1;

    setPremium(true);

  }, []);

  // =========================================
  // LOAD EXPENSES AND VERIFY SESSION
  // =========================================

  useEffect(() => {

    const controller = new AbortController();

    const { signal } = controller;

    // =======================================
    // FETCH EXPENSES
    // =======================================

    async function loadExpenses() {

      try {

        const data = await request(
          "/expenses",
          { signal }
        );

        if (signal.aborted) return;

        if (

          !Array.isArray(data?.expenses) ||

          !Array.isArray(data?.categories)

        ) {

          throw new Error(
            "Could not read the expense list."
          );

        }

        setExpenses(data.expenses);

        setCategories(data.categories);

        setStatus("ready");

      } catch (err) {

        if (
          signal.aborted ||
          err.status === 401
        ) {
          return;
        }

        setError(err.message);

        setStatus("failed");

      }
    }

    // =======================================
    // CHECK SESSION ACROSS TABS
    // =======================================

    function checkSession() {

      if (getToken() === sessionToken) {
        return true;
      }

      window.location.reload();

      return false;
    }

    // =======================================
    // REFRESH PREMIUM MEMBERSHIP STATUS
    // =======================================

    async function refreshProfile() {

      if (!checkSession()) return;

      setToday(new Date());

      const version = ++profileVersion.current;

      try {

        const data = await request(

          "/auth/me",

          { signal }

        );

        if (
          signal.aborted ||
          version !== profileVersion.current
        ) {
          return;
        }

        // Verify current account

        if (data.user.id !== user.id) {

          window.location.reload();

          return;

        }

        // Synchronize latest membership status

        setPremium(
          data.user.isPremium === true
        );

      } catch {
        // Authentication errors are handled
        // by the request function.
      }
    }

    // Initial expense loading

    loadExpenses();

    // Automatically update date

    const timer = setInterval(

      () => setToday(new Date()),

      60000

    );

    // Check profile when tab regains focus

    window.addEventListener(
      "focus",
      refreshProfile
    );

    // Detect login and logout in other tabs

    window.addEventListener(
      "storage",
      checkSession
    );

    // Cleanup

    return () => {

      controller.abort();

      clearInterval(timer);

      window.removeEventListener(
        "focus",
        refreshProfile
      );

      window.removeEventListener(
        "storage",
        checkSession
      );

    };

  }, [
    request,
    sessionToken,
    user.id,
  ]);

  // =========================================
  // AUTOMATIC TOAST REMOVAL
  // =========================================

  useEffect(() => {

    if (!notice) return;

    const timer = setTimeout(

      () => setNotice(""),

      2700

    );

    return () => clearTimeout(timer);

  }, [notice]);

  // =========================================
  // ADD EXPENSE
  // =========================================

  async function addExpense(body) {

    setAction("save");

    setNotice("");

    try {

      const { expense } = await request(

        "/expenses",

        {
          method: "POST",
          body,
        }

      );

      if (!expense?.id) {

        throw new Error(
          "Could not confirm the save. Refresh before trying again."
        );

      }

      // Add expense immediately to dashboard

      setExpenses((rows) => [

        expense,

        ...rows,

      ]);

      setToday(new Date());

      setFilter("");

      setNotice(

        money(expense.amount) +

        " added to your expenses."

      );

    } finally {

      setAction("");

    }
  }

  // =========================================
  // DELETE EXPENSE
  // =========================================

  async function deleteExpense(id) {

    if (busy) return;

    setAction("delete");

    setNotice("");

    try {

      await request(

        "/expenses/" +
          encodeURIComponent(id),

        {
          method: "DELETE",
        }

      );

      setExpenses((rows) =>

        rows.filter(
          (row) => row.id !== id
        )

      );

      setNotice("Expense deleted.");

    } catch (err) {

      if (err.status !== 404) {
        throw err;
      }

      // Remove unavailable expense from UI

      setExpenses((rows) =>

        rows.filter(
          (row) => row.id !== id
        )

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

      await api(

        "/auth/logout",

        {
          method: "POST",
          body: {},
        }

      );

    } catch {
      // Local logout should work
      // even when the backend is offline.
    } finally {

      // Clear unfinished checkout details

      clearCheckout(user.id);

      // Remove JWT

      if (getToken() === sessionToken) {

        clearToken();

      }

      // Return to login page

      onExit();

    }
  }

  // =========================================
  // DASHBOARD UI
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

      {/* MAIN DASHBOARD */}

      <main className="pf-wrap">

        {/* DASHBOARD HEADING */}

        <div className="pf-heading">

          <div>

            <h1>
              Daily expenses
            </h1>

            <p className="pf-date">

              <CalendarDays
                size={16}
                aria-hidden="true"
              />

              {calendar.format(today)}

            </p>

          </div>

          {/* PREMIUM MEMBERSHIP BUTTON */}

          <PremiumButton
            key={user.id}

            userId={user.id}

            isPremium={isPremium}

            request={request}

            onActivated={activatePremium}

            disabled={busy}
          />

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

            {/* EXPENSE SUMMARY */}

            <Summary
              expenses={expenses}
              today={today}
            />

            <div className="pf-grid">

              {/* ADD EXPENSE FORM */}

              <ExpenseForm
                categories={categories}

                onSave={addExpense}

                busy={busy}

                saving={action === "save"}
              />

              {/* EXPENSE HISTORY */}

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

      {/* TOAST NOTIFICATION */}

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