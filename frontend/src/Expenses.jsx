import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CalendarDays,
  Sparkles,
  LogOut,
  Plus,
  Wallet,
} from "lucide-react";

import {
  api,
  getToken,
  clearToken,
} from "./api.js";

import Reports from "./Reports.jsx";

import Pagination, {
  useExpensePage,
} from "./Pagination.jsx";

import ExpenseHistory from "./ExpenseHistory.jsx";

import PremiumButton, {
  clearCheckout,
} from "./PremiumButton.jsx";

import "./expenses.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

const calendar = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function money(amount) {
  return currency.format(Number(amount));
}

function Summary({ days, today }) {
  const key = today.toLocaleDateString(
    "sv-SE",
    {
      timeZone: "Asia/Kolkata",
    }
  );

  const day = days.filter(
    (r) => r.day === key
  );

  const month = days.filter(
    (r) =>
      r.day.startsWith(key.slice(0, 7))
  );

  return (
    <section
      className="pf-summary"
      aria-label="Spending totals"
    >
      {[
        ["Spent today", day],
        ["This month", month],
      ].map(([label, rows]) => {
        const count = rows.reduce(
          (a, r) => a + r.count,
          0
        );

        const sum = rows.reduce(
          (a, r) => a + r.expense,
          0
        );

        return (
          <div key={label}>
            <p>{label}</p>

            <strong>
              {money(sum / 100)}
            </strong>

            <span>
              {count}{" "}
              {count === 1
                ? "expense"
                : "expenses"}
            </span>
          </div>
        );
      })}
    </section>
  );
}

function ExpenseForm({
  categories,
  onSave,
  busy,
  saving,
  request,
}) {
  const [amount, setAmount] = useState("");

  const [description, setDescription] =
    useState("");

  const [note, setNote] = useState("");

  const [result, setResult] = useState(null);

  const [error, setError] = useState("");

  const amountInput = useRef(null);

  const text = description.trim();

  const current =
    result?.text === text
      ? result
      : null;

  const category = current?.category || "";

  const pending = Boolean(
    text && !current
  );

  useEffect(() => {
    if (!text || current) return;

    const controller = new AbortController();

    const { signal } = controller;

    const timer = setTimeout(async () => {
      try {
        const data = await request(
          "/ai/analyze",
          {
            method: "POST",

            body: {
              mode: "category",
              text,
            },

            signal,
          }
        );

        if (signal.aborted) return;

        if (
          !categories.includes(data?.category)
        ) {
          throw new Error(
            "The AI returned an unknown category."
          );
        }

        setResult({
          text,
          category: data.category,
        });
      } catch (err) {
        if (!signal.aborted) {
          setResult({
            text,

            error:
              err.message ||
              "Could not detect the category.",
          });
        }
      }
    }, 650);

    return () => {
      clearTimeout(timer);

      controller.abort();
    };
  }, [
    text,
    current,
    categories,
    request,
  ]);

  async function submit(event) {
    event.preventDefault();

    if (busy || !text || !category) {
      return;
    }

    if (
      !/^\d{1,9}(\.\d{1,2})?$/.test(amount) ||
      Number(amount) <= 0
    ) {
      return setError(
        "Enter a positive amount with up to two decimal places."
      );
    }

    try {
      await onSave({
  amount,
  description: text,
  category,
  note: note.trim() || null
});

setNote("");

      setAmount("");

      setDescription("");

      setResult(null);

      setError("");

      amountInput.current?.focus();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form
      className="pf-card pf-form"
      onSubmit={submit}
      onInput={() => setError("")}
    >
      <h2>
        <Wallet size={21} />

        New expense
      </h2>

      <label htmlFor="amount">
        Amount
      </label>

      <div className="pf-field pf-amount">
        <span>₹</span>

        <input
          ref={amountInput}
          id="amount"
          name="amount"
          type="number"
          required
          min="0.01"
          step="0.01"
          max="999999999.99"
          inputMode="decimal"
          placeholder="0.00"
          readOnly={busy}
          value={amount}
          onChange={(e) =>
            setAmount(e.target.value)
          }
        />

        <small>INR</small>
      </div>

      <label htmlFor="description">
        Description
      </label>

      <div className="pf-field">
        <input
          id="description"
          name="description"
          required
          maxLength={160}
          placeholder="Lunch at Domino’s"
          readOnly={busy}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);

            if (
              e.target.value.trim() !== text
            ) {
              setResult(null);
            }
          }}
        />
      </div>

      <label htmlFor="category">
        AI category
      </label>

      <output
        id="category"
        className="pf-field pf-auto-category"
        aria-live="polite"
      >
        <Sparkles
          size={17}
          aria-hidden="true"
        />

        {category ||
          (pending
            ? "Detecting…"
            : current?.error
              ? "Unavailable"
              : "Automatic")}
      </output>
      <label
  className="pf-note-field"
  htmlFor="note"
>
  Note (optional)

  <span className="pf-field">
    <input
      id="note"
      name="note"
      type="text"
      maxLength={255}
      placeholder="Shared with friends"
      value={note}
      readOnly={busy}
      onChange={event =>
        setNote(event.target.value)
      }
    />
  </span>
</label>
      <button
        className="pf-add"
        type="submit"
        disabled={busy || !category}
      >
        <Plus size={19} />

        {saving
          ? "Saving…"
          : "Add expense"}
      </button>

      {current?.error ? (
        <p
          className="pf-error"
          role="alert"
        >
          {current.error}{" "}

          <button
            type="button"
            className="pf-ai-retry"
            onClick={() => setResult(null)}
          >
            Try again
          </button>
        </p>
      ) : error ? (
        <p
          className="pf-error"
          role="alert"
        >
          {error}
        </p>
      ) : (
        <p className="pf-ai-note">
          Gemini uses your description to choose
          a category.
        </p>
      )}
    </form>
  );
}

export default function Expenses({
  user,
  logo,
  onExit,
}) {
  const [days, setDays] = useState([]);

  const [revision, setRevision] = useState(0);

  const [categories, setCategories] =
    useState([]);

  const [status, setStatus] =
    useState("loading");

  const [action, setAction] = useState("");

  const [notice, setNotice] = useState("");

  const [error, setError] = useState("");

  const [filter, setFilter] = useState("");

  const [today, setToday] = useState(
    () => new Date()
  );

  const [isPremium, setPremium] = useState(
    user.isPremium === true
  );

  const [sessionToken] = useState(getToken);

  const profileVersion = useRef(0);

  const busy = Boolean(action);

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const request = useCallback(
    async (path, options = {}) => {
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
        const data = await api(
          path,
          options
        );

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

  const history = useExpensePage(
    request,
    "category=" + encodeURIComponent(filter),
    revision
  );

  const activatePremium = useCallback(() => {
    profileVersion.current += 1;

    setPremium(true);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadExpenses() {
      try {
        const data = await request(
          "/expenses?view=totals",
          {
            signal,
          }
        );

        if (signal.aborted) return;

        if (
          !Array.isArray(data?.days) ||
          !Array.isArray(data?.categories)
        ) {
          throw new Error(
            "Could not read the expense list."
          );
        }

        setDays(data.days);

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

    loadExpenses();

    return () => controller.abort();
  }, [
    request,
    revision,
    isPremium,
  ]);

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    function checkSession() {
      if (getToken() === sessionToken) {
        return true;
      }

      window.location.reload();

      return false;
    }

    async function refreshProfile() {
      if (!checkSession()) return;

      setToday(new Date());

      const version = ++profileVersion.current;

      try {
        const data = await request(
          "/auth/me",
          {
            signal,
          }
        );

        if (
          signal.aborted ||
          version !== profileVersion.current
        ) {
          return;
        }

        if (data.user.id !== user.id) {
          window.location.reload();

          return;
        }

        setPremium(
          data.user.isPremium === true
        );
      } catch {
        return;
      }
    }

    const timer = setInterval(
      () => setToday(new Date()),
      60000
    );

    window.addEventListener(
      "focus",
      refreshProfile
    );

    window.addEventListener(
      "storage",
      checkSession
    );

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

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(
      () => setNotice(""),
      2700
    );

    return () => clearTimeout(timer);
  }, [notice]);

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

      history.go(1);

      setRevision((n) => n + 1);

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

  async function deleteExpense(id) {
    if (busy) return;

    setAction("delete");

    setNotice("");

    try {
      await request(
        "/expenses/" + encodeURIComponent(id),
        {
          method: "DELETE",
        }
      );

      setRevision((n) => n + 1);

      setNotice("Expense deleted.");
    } catch (err) {
      if (err.status !== 404) {
        throw err;
      }

      setRevision((n) => n + 1);

      setNotice(
        "This expense is no longer available."
      );
    } finally {
      setAction("");
    }
  }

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
      return;
    } finally {
      clearCheckout(user.id);

      if (getToken() === sessionToken) {
        clearToken();
      }

      onExit();
    }
  }

  return (
    <div className="pf-ledger">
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

      <main className="pf-wrap">
        <div className="pf-heading">
          <div>
            <h1>Daily expenses</h1>

            <p className="pf-date">
              <CalendarDays
                size={16}
                aria-hidden="true"
              />

              {calendar.format(today)}
            </p>
          </div>

          <PremiumButton
            key={user.id}
            userId={user.id}
            isPremium={isPremium}
            request={request}
            onActivated={activatePremium}
            disabled={busy}
          />
        </div>

        {status === "loading" && (
          <p role="status">
            Loading your expenses…
          </p>
        )}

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
              type="button"
              onClick={() =>
                window.location.reload()
              }
            >
              Try again
            </button>
          </>
        )}

        {status === "ready" && (
          <>
            <Summary
              days={days}
              today={today}
            />

            <Reports
              days={days}
              request={request}
              isPremium={isPremium}
            />

            <div className="pf-grid">
              <ExpenseForm
                request={request}
                categories={categories}
                onSave={addExpense}
                busy={busy}
                saving={action === "save"}
              />

              <div
                style={{
                  minWidth: 0,
                }}
              >
                {history.data && (
                  <ExpenseHistory
                    expenses={
                      history.data.expenses
                    }
                    categories={categories}
                    filter={filter}
                    setFilter={setFilter}
                    onDelete={deleteExpense}
                    busy={busy}
                    money={money}
                    today={today}
                  />
                )}

                <Pagination
                  state={history}
                  disabled={busy}
                />
              </div>
            </div>
          </>
        )}
      </main>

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