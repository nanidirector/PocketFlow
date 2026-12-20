import {
  useRef,
  useState,
} from "react";

import Pagination, {
  useExpensePage,
} from "./Pagination.jsx";

import {
  ChartNoAxesCombined,
  Download,
  LockKeyhole,
  X,
} from "lucide-react";

import "./reports.css";

const dateFormat = new Intl.DateTimeFormat(
  "en-IN",
  {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }
);

const currency = new Intl.NumberFormat(
  "en-IN",
  {
    style: "currency",
    currency: "INR",
  }
);

const money = (n) =>
  currency.format(n / 100);

const pad = (n) =>
  String(n).padStart(2, "0");

function dateKey(d) {
  return [
    d.getFullYear(),
    pad(d.getMonth() + 1),
    pad(d.getDate()),
  ].join("-");
}

function display(day) {
  return dateFormat.format(
    new Date(day + "T12:00:00")
  );
}

export function isIncome(row) {
  return /^(income|salary)$/i.test(
    String(
      row.type || row.category
    ).trim()
  );
}

function prepare(expenses) {
  return expenses
    .map((row) => {
      const amount = Math.round(
        Number(row.amount) * 100
      );

      const income = isIncome(row);

      return {
        ...row,

        day: new Date(
          row.createdAt
        ).toLocaleDateString("sv-SE", {
          timeZone: "Asia/Kolkata",
        }),

        income: income ? amount : 0,

        expense: income ? 0 : amount,
      };
    })
    .sort((a, b) =>
      a.day.localeCompare(b.day)
    );
}

function period(mode, day) {
  if (mode === "All") {
    return ["", "", "All time"];
  }

  if (mode === "Daily") {
    return [
      day,
      day,
      display(day),
    ];
  }

  const d = new Date(
    day + "T12:00:00"
  );

  if (mode === "Monthly") {
    const month = day.slice(0, 7);

    return [
      month + "-01",

      dateKey(
        new Date(
          d.getFullYear(),
          d.getMonth() + 1,
          0
        )
      ),

      d.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      }),
    ];
  }

  d.setDate(
    d.getDate() -
      ((d.getDay() + 6) % 7)
  );

  const start = dateKey(d);

  d.setDate(d.getDate() + 6);

  const end = dateKey(d);

  return [
    start,
    end,
    display(start) + " – " + display(end),
  ];
}

function groups(rows, length) {
  const map = new Map();

  for (const row of rows) {
    const key = row.day.slice(
      0,
      length
    );

    if (!map.has(key)) {
      map.set(key, []);
    }

    map.get(key).push(row);
  }

  return [...map];
}

function totals(rows) {
  const income = rows.reduce(
    (n, r) => n + r.income,
    0
  );

  const expense = rows.reduce(
    (n, r) => n + r.expense,
    0
  );

  return [
    income,
    expense,
    income - expense,
  ];
}

function saveCSV(rows, name) {
  function quote(value) {
    const text = String(value ?? "");

    const safe = /^\s*[=+@-]/.test(text)
      ? "'" + text
      : text;

    return (
      '"' +
      safe.replaceAll('"', '""') +
      '"'
    );
  }

  const data = [
    [
      "Date",
      "Description",
      "Category",
      "Income (INR)",
      "Expense (INR)",
      "Notes",
    ],

    ...rows.map((r) => [
      r.day,
      r.description,
      r.category,

      (r.income / 100).toFixed(2),

      (r.expense / 100).toFixed(2),

      r.notes || r.note || "",
    ]),
  ];

  const csv = data
    .map((line) =>
      line.map(quote).join(",")
    )
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF", csv],
    {
      type: "text/csv;charset=utf-8",
    }
  );

  const link =
    document.createElement("a");

  link.href = URL.createObjectURL(blob);

  link.download =
    "PocketFlow-" + name + ".csv";

  document.body.append(link);

  link.click();

  link.remove();

  setTimeout(
    () => URL.revokeObjectURL(link.href),
    1000
  );
}

function SummaryRow({
  label,
  rows,
  daily = false,
}) {
  const [
    income,
    expense,
    savings,
  ] = totals(rows);

  return (
    <tr className="pfr-total">
      <th scope="row">
        {label}
      </th>

      {daily && (
        <td
          className="pfr-wide"
          colSpan={2}
        />
      )}

      <td>
        {money(income)}
      </td>

      <td>
        {money(expense)}
      </td>

      {!daily && (
        <td>
          {money(savings)}
        </td>
      )}
    </tr>
  );
}

function Report({
  days,
  request,
  close,
}) {
  const [mode, setMode] = useState("All");

  const [day, setDay] = useState(() =>
    new Date().toLocaleDateString(
      "sv-SE",
      {
        timeZone: "Asia/Kolkata",
      }
    )
  );

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [
    start,
    end,
    label,
  ] = period(mode, day);

  const range = start
    ? "&start=" + start + "&end=" + end
    : "";

  const report = useExpensePage(
    request,
    "view=report" + range
  );

  const entries = prepare(
    report.data?.expenses || []
  );

  const rows = start
    ? days.filter(
        (r) =>
          r.day >= start &&
          r.day <= end
      )
    : days;

  const byDay = new Map(
    rows.map((r) => [r.day, r])
  );

  const notes = entries.filter(
    (r) => r.notes || r.note
  );

  const [
    income,
    expense,
    savings,
  ] = totals(rows);

  async function download() {
    if (
      saving ||
      !report.data?.total
    ) {
      return;
    }

    setSaving(true);

    setError("");

    try {
      const data = await request(
        "/expenses?view=csv" + range
      );

      if (
        !Array.isArray(data?.expenses)
      ) {
        throw new Error(
          "Could not read the CSV data."
        );
      }

      saveCSV(
        prepare(data.expenses),

        mode +
          (start ? "-" + start : "")
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="pfr-head">
        <div>
          <small>
            POCKETFLOW · PREMIUM
          </small>

          <h2 id="pfr-title">
            Day to Day Expenses
          </h2>
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="Close report"
        >
          <X size={20} />
        </button>
      </div>

      <div className="pfr-tools">
        <div className="pfr-tabs">
          {[
            "All",
            "Daily",
            "Weekly",
            "Monthly",
          ].map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => {
                setError("");

                setMode(m);
              }}
            >
              {m}
            </button>
          ))}
        </div>

        {mode !== "All" && (
          <input
            type="date"
            aria-label="Choose a date in the report period"
            value={day}
            onChange={(e) => {
              setError("");

              if (e.target.value) {
                setDay(e.target.value);
              }
            }}
          />
        )}

        <button
          type="button"
          className="pfr-save"
          disabled={
            !report.data?.total ||
            saving
          }
          onClick={download}
        >
          <Download size={17} />

          {saving
            ? "Downloading…"
            : "Download CSV"}
        </button>
      </div>

      <h3 aria-live="polite">
        {label}
      </h3>

      {error && (
        <p role="alert">
          {error}
        </p>
      )}

      <Pagination state={report} />

      {!report.data ? null : !report.data.total ? (
        <p>
          No transactions in this period.
        </p>
      ) : (
        <>
          <div className="pfr-stats">
            <div>
              Income

              <strong>
                {money(income)}
              </strong>
            </div>

            <div>
              Expenses

              <strong>
                {money(expense)}
              </strong>
            </div>

            <div>
              Savings

              <strong>
                {money(savings)}
              </strong>
            </div>
          </div>

          <div
            className="pfr-scroll"
            tabIndex={0}
          >
            <table
              aria-label="Transactions"
            >
              <thead>
                <tr>
                  <th className="pfr-wide">
                    Date
                  </th>

                  <th className="pfr-text">
                    Description
                  </th>

                  <th className="pfr-wide">
                    Category
                  </th>

                  <th>
                    Income
                  </th>

                  <th>
                    Expense
                  </th>
                </tr>
              </thead>

              {groups(entries, 10).map(
                ([date, items]) => (
                  <tbody key={date}>
                    {items.map((r) => (
                      <tr key={r.id}>
                        <td className="pfr-wide">
                          {display(date)}
                        </td>

                        <td className="pfr-text">
                          {r.description}

                          <small className="pfr-mobile">
                            {display(date)}
                            {" · "}
                            {r.category}
                          </small>
                        </td>

                        <td className="pfr-wide">
                          {r.category}
                        </td>

                        <td>
                          {r.income
                            ? money(r.income)
                            : "—"}
                        </td>

                        <td>
                          {r.expense
                            ? money(r.expense)
                            : "—"}
                        </td>
                      </tr>
                    ))}

                    <SummaryRow
                      label="Day total"
                      rows={
                        byDay.has(date)
                          ? [byDay.get(date)]
                          : items
                      }
                      daily
                    />
                  </tbody>
                )
              )}

              <tfoot>
                <SummaryRow
                  label="Period total"
                  rows={rows}
                  daily
                />
              </tfoot>
            </table>
          </div>

          {mode === "All" &&
            groups(rows, 4).map(
              ([year, yearEntries]) => (
                <section key={year}>
                  <h3>
                    Yearly report · {year}
                  </h3>

                  <div
                    className="pfr-scroll"
                    tabIndex={0}
                  >
                    <table
                      aria-label={
                        "Yearly report " +
                        year
                      }
                    >
                      <thead>
                        <tr>
                          <th>
                            Month
                          </th>

                          <th>
                            Income
                          </th>

                          <th>
                            Expense
                          </th>

                          <th>
                            Savings
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {groups(
                          yearEntries,
                          7
                        ).map(
                          ([month, items]) => (
                            <tr key={month}>
                              <td>
                                {new Date(
                                  month +
                                    "-01T12:00:00"
                                ).toLocaleString(
                                  "en-IN",
                                  {
                                    month: "long",
                                  }
                                )}
                              </td>

                              {totals(items).map(
                                (value, index) => (
                                  <td key={index}>
                                    {money(value)}
                                  </td>
                                )
                              )}
                            </tr>
                          )
                        )}
                      </tbody>

                      <tfoot>
                        <SummaryRow
                          label="Year total"
                          rows={yearEntries}
                        />
                      </tfoot>
                    </table>
                  </div>
                </section>
              )
            )}

          <h3>
            Notes on this page
          </h3>

          {notes.length ? (
            <table aria-label="Notes">
              <thead>
                <tr>
                  <th>
                    Date
                  </th>

                  <th className="pfr-text">
                    Notes
                  </th>
                </tr>
              </thead>

              <tbody>
                {notes.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {display(r.day)}
                    </td>

                    <td className="pfr-text">
                      {r.notes || r.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>
              No notes on this page.
            </p>
          )}
        </>
      )}
    </>
  );
}

export default function Reports({
  days = [],
  request,
  isPremium,
}) {
  const dialog = useRef(null);

  const [open, setOpen] = useState(false);

  return (
    <section className="pfr">
      <div className="pfr-bar">
        <ChartNoAxesCombined size={21} />

        <strong>
          Income &amp; expense reports
        </strong>

        {isPremium ? (
          <button
            type="button"
            onClick={() => {
              dialog.current.showModal();

              dialog.current.scrollTop = 0;

              setOpen(true);
            }}
          >
            View report
          </button>
        ) : (
          <button
            type="button"
            disabled
          >
            <LockKeyhole size={16} />

            Download CSV · Premium
          </button>
        )}
      </div>

      {isPremium && (
        <dialog
          ref={dialog}
          onClose={() => setOpen(false)}
          aria-labelledby="pfr-title"
        >
          {open && (
            <Report
              days={days}
              request={request}
              close={() =>
                dialog.current.close()
              }
            />
          )}
        </dialog>
      )}
    </section>
  );
}