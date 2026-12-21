import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeft,
  Sparkles,
  LogOut,
  Plus,
  Wallet,
  LoaderCircle
} from "lucide-react";

import {
  api,
  getToken,
  clearToken
} from "./api.js";

import Reports from "./Reports.jsx";

import Pagination, {
  useExpensePage
} from "./Pagination.jsx";

import ExpenseHistory from "./ExpenseHistory.jsx";

import PremiumButton, {
  clearCheckout
} from "./PremiumButton.jsx";

import "./expenses.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const calendar = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
});

function money(amount) {
  return currency.format(Number(amount));
}

const entering =
  window.location.pathname.replace(/\/+$/, "") ===
  "/transactions";

function Summary({ summary }) {
  const cards = [
    {
      key: "balance",
      title: "Net balance",
      icon: Wallet
    },
    {
      key: "income",
      title: "Total income",
      icon: ArrowDownLeft
    },
    {
      key: "expense",
      title: "Total expenses",
      icon: ArrowUpRight
    }
  ];

  return (
    <section
      className="tx-cards"
      aria-label="Financial overview"
    >
      {cards.map(({ key, title, icon: Icon }) => (
        <article
          key={key}
          className={`tx-${key}`}
        >
          <span>
            <Icon size={20} />
            {title}
          </span>

          <strong>
            {money(summary[key])}
          </strong>
        </article>
      ))}
    </section>
  );
}

function TransactionForm({
  categories,
  request,
  busy,
  saving,
  onSave
}) {
  const [type, setType] = useState("expense");

  const [amount, setAmount] = useState("");

  const [description, setDescription] =
    useState("");

  const [note, setNote] = useState("");

  const [result, setResult] = useState(null);

  const [error, setError] = useState("");

  const [attempt, setAttempt] = useState(0);

  const submitting = useRef(false);

  const amountInput = useRef(null);

  const text = description.trim();

  const income = type === "income";

  const current =
    result?.type === type &&
    result.text === text
      ? result
      : null;

  const category = current?.category;

  const detecting = Boolean(text && !current);

  useEffect(() => {
    if (!text) return;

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
              type
            },

            signal
          }
        );

        if (signal.aborted) return;

        if (
          !data?.category ||
          !categories.includes(data.category)
        ) {
          throw new Error(
            "The AI returned an invalid category."
          );
        }

        setResult({
          type,
          text,
          category: data.category
        });
      } catch (err) {
        if (signal.aborted) return;

        setResult({
          type,
          text,
          error:
            err.message ||
            "Unable to detect the category."
        });
      }
    }, 600);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    text,
    type,
    request,
    categories,
    attempt
  ]);

  function changeType(value) {
    if (busy || value === type) return;

    setType(value);
    setResult(null);
    setError("");
  }

  function retryCategory() {
    setResult(null);

    setAttempt(previous => previous + 1);
  }

  async function submit(event) {
    event.preventDefault();

    if (
      busy ||
      submitting.current ||
      !category ||
      !text
    ) {
      return;
    }

    if (
      !/^\d{1,9}(\.\d{1,2})?$/.test(amount) ||
      Number(amount) <= 0
    ) {
      setError(
        "Enter a valid positive amount with up to two decimal places."
      );

      return;
    }

    submitting.current = true;

    setError("");

    try {
      await onSave({
        type,
        amount,
        description: text,
        category,
        note: note.trim() || null
      });

      setAmount("");
      setDescription("");
      setNote("");
      setResult(null);
      setError("");

      window.requestAnimationFrame(() => {
        amountInput.current?.focus();
      });
    } catch (err) {
      setError(
        err.message ||
          "Unable to save the transaction."
      );
    } finally {
      submitting.current = false;
    }
  }

  return (
    <form
      className="pf-card tx-form"
      data-type={type}
      onSubmit={submit}
      onInput={() => setError("")}
    >
      <div className="tx-line">
        <div className="tx-form-heading">
          <h2>New transaction</h2>

          <p>
            {income
              ? "Record money you have received."
              : "Record money you have spent."}
          </p>
        </div>

        <div
          className="tx-switch"
          role="group"
          aria-label="Transaction type"
        >
          <button
            type="button"
            disabled={busy}
            aria-pressed={type === "expense"}
            onClick={() => changeType("expense")}
          >
            <ArrowUpRight size={17} />
            Expense
          </button>

          <button
            type="button"
            disabled={busy}
            aria-pressed={type === "income"}
            onClick={() => changeType("income")}
          >
            <ArrowDownLeft size={17} />
            Income
          </button>
        </div>
      </div>

      <div className="tx-fields">
        <label>
          Amount (₹)

          <input
            ref={amountInput}
            type="number"
            name="amount"
            inputMode="decimal"
            min="0.01"
            max="999999999.99"
            step="0.01"
            placeholder="0.00"
            required
            value={amount}
            disabled={busy}
            onChange={event =>
              setAmount(event.target.value)
            }
          />
        </label>

        <label>
          Description

          <input
            type="text"
            name="description"
            maxLength={160}
            required
            autoComplete="off"
            value={description}
            disabled={busy}
            placeholder={
              income
                ? "Monthly salary or freelance payment"
                : "Dinner at Swiggy"
            }
            onChange={event => {
              const value = event.target.value;

              if (value.trim() !== text) {
                setResult(null);
              }

              setDescription(value);
            }}
          />
        </label>

        <label>
          Note (optional)

          <input
            type="text"
            name="note"
            maxLength={255}
            value={note}
            disabled={busy}
            placeholder="Add extra details"
            onChange={event =>
              setNote(event.target.value)
            }
          />
        </label>

        <button
          className="tx-button"
          type="submit"
          disabled={
            busy ||
            !category ||
            !text ||
            !amount
          }
        >
          {saving ? (
            <LoaderCircle
              size={18}
              className="tx-spin"
            />
          ) : (
            <Plus size={18} />
          )}

          {saving
            ? "Saving…"
            : income
              ? "Add income"
              : "Add expense"}
        </button>
      </div>

      <output
        className="tx-ai"
        aria-live="polite"
      >
        {detecting ? (
          <LoaderCircle
            size={17}
            className="tx-spin"
          />
        ) : (
          <Sparkles size={17} />
        )}

        {current?.error ? (
          <>
            {current.error}

            <button
              type="button"
              disabled={busy}
              onClick={retryCategory}
            >
              Retry
            </button>
          </>
        ) : category ? (
          <>
            AI category

            <strong className="tx-category">
              {category}
            </strong>
          </>
        ) : detecting ? (
          "Detecting category…"
        ) : (
          "Gemini automatically categorizes your description."
        )}
      </output>

      {error && (
        <p
          className="pf-error"
          role="alert"
        >
          {error}
        </p>
      )}
    </form>
  );
}

export default function Expenses({
  user,
  logo,
  onExit
}) {
  const [summary, setSummary] = useState(null);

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
    user.isPremium === true ||
      user.isPremium === 1
  );

  const [sessionToken] = useState(getToken);

  const profileVersion = useRef(0);

  const busy = Boolean(action);

  const firstName =
    user.name.trim().split(/\s+/)[0];

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0])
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

    async function loadTransactions() {
      try {
        const data = await request(
          "/expenses?view=totals",
          { signal }
        );

        if (signal.aborted) return;

        if (
          !Array.isArray(data?.days) ||
          !Array.isArray(data?.categories)
        ) {
          throw new Error(
            "Unable to load transaction data."
          );
        }

        if (
          !data.summary ||
          data.summary.income == null ||
          data.summary.expense == null ||
          data.summary.balance == null
        ) {
          throw new Error(
            "Financial totals are missing. Check your updated expense controller."
          );
        }

        setSummary(data.summary);

        setDays(data.days);

        setCategories(data.categories);

        setError("");

        setStatus("ready");
      } catch (err) {
        if (
          signal.aborted ||
          err.status === 401
        ) {
          return;
        }

        setError(
          err.message ||
            "Unable to load your dashboard."
        );

        setStatus("failed");
      }
    }

    loadTransactions();

    return () => controller.abort();
  }, [
    request,
    revision,
    isPremium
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
          { signal }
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
          data.user.isPremium === true ||
            data.user.isPremium === 1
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
    user.id
  ]);

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(
      () => setNotice(""),
      3000
    );

    return () => clearTimeout(timer);
  }, [notice]);

  async function addTransaction(body) {
    if (busy) return;

    setAction("save");

    setNotice("");

    try {
      const { expense } = await request(
        "/expenses",
        {
          method: "POST",
          body
        }
      );

      if (!expense?.id) {
        throw new Error(
          "Could not confirm the save. Refresh before trying again."
        );
      }

      history.go(1);

      setFilter("");

      setRevision(previous => previous + 1);

      setToday(new Date());

      setNotice(
        expense.type === "income"
          ? `${money(expense.amount)} income added successfully.`
          : `${money(expense.amount)} expense added successfully.`
      );
    } finally {
      setAction("");
    }
  }

  async function deleteTransaction(id) {
    if (busy) return;

    setAction("delete");

    setNotice("");

    try {
      await request(
        "/expenses/" + encodeURIComponent(id),
        {
          method: "DELETE"
        }
      );

      setRevision(previous => previous + 1);

      setNotice("Transaction deleted successfully.");
    } catch (err) {
      if (err.status !== 404) {
        throw err;
      }

      setRevision(previous => previous + 1);

      setNotice(
        "This transaction is no longer available."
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
      await api("/auth/logout", {
        method: "POST",
        body: {}
      });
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

  function retryLoading() {
    setError("");

    setStatus("loading");

    setRevision(previous => previous + 1);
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
            <LogOut size={16} />

            {action === "logout"
              ? "Logging out…"
              : "Log out"}
          </button>
        </div>
      </header>

      <main className="pf-wrap">
        {!entering && (
          <aside className="tx-line tx-promo">
            <div>
              <strong>
                {isPremium
                  ? "PocketFlow Premium"
                  : "Upgrade to Premium"}
              </strong>

              <p>
                Detailed reports, CSV downloads
                and the spending leaderboard.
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
          </aside>
        )}

        <div className="tx-line tx-head">
          <div>
            <h1>
              {entering ? (
                "Transactions"
              ) : (
                <>
                  Welcome back,{" "}
                  <span>{firstName}</span>
                </>
              )}
            </h1>

            <p>
              {entering
                ? "Manage your income and expenses in one place."
                : "All-time overview · " +
                  calendar.format(today)}
            </p>
          </div>

          <a
            className="tx-button"
            href={
              entering
                ? "/dashboard"
                : "/transactions"
            }
          >
            {entering ? (
              <>
                <ArrowLeft size={18} />
                Dashboard
              </>
            ) : (
              <>
                <Plus size={18} />
                Add transaction
              </>
            )}
          </a>
        </div>

        {status === "loading" && (
          <div
            className="tx-loading"
            role="status"
          >
            <LoaderCircle
              size={28}
              className="tx-spin"
            />

            <p>Loading your transactions…</p>
          </div>
        )}

        {status === "failed" && (
          <div className="pf-card tx-failed">
            <p
              className="pf-error"
              role="alert"
            >
              {error}
            </p>

            <button
              className="pf-retry"
              type="button"
              onClick={retryLoading}
            >
              Try again
            </button>
          </div>
        )}

        {status === "ready" && (
          <>
            {entering ? (
              <TransactionForm
                request={request}
                categories={categories}
                onSave={addTransaction}
                busy={busy}
                saving={action === "save"}
              />
            ) : (
              <>
                <Summary summary={summary} />

                <Reports
                  days={days}
                  request={request}
                  isPremium={isPremium}
                />
              </>
            )}

            <div className="pf-grid">
              <div className="tx-history-wrap">
                {history.data && (
                  <ExpenseHistory
                    expenses={history.data.expenses}
                    categories={categories}
                    filter={filter}
                    setFilter={setFilter}
                    onDelete={deleteTransaction}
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