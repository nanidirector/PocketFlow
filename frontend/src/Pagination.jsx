import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

const sizes = ["5", "8", "10", "20", "30", "40"];

const PageSizeContext = createContext(null);

function readSize(key) {
  try {
    const value = localStorage.getItem(key);

    return sizes.includes(value) ? value : "10";
  } catch {
    return "10";
  }
}

export function PageSizeProvider({ userId, children }) {
  const key = "pocketflow:pageSize:" + userId;

  const [size, setSize] = useState(() => readSize(key));

  const [saveFailed, setSaveFailed] = useState(false);

  function changeSize(value) {
    if (!sizes.includes(value)) {
      return;
    }

    setSize(value);

    try {
      localStorage.setItem(key, value);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }

  useEffect(() => {
    function sync(event) {
      if (event.key === key || event.key === null) {
        setSize(readSize(key));
        setSaveFailed(false);
      }
    }

    window.addEventListener("storage", sync);

    return () => {
      window.removeEventListener("storage", sync);
    };
  }, [key]);

  return (
    <PageSizeContext.Provider
      value={{
        size,
        changeSize,
        saveFailed
      }}
    >
      {children}
    </PageSizeContext.Provider>
  );
}

export function useExpensePage(
  request,
  filters,
  revision = 0
) {
  const { size } = useContext(PageSizeContext);

  const query = filters + "&size=" + size;

  const [selection, setSelection] = useState({
    query,
    page: 1
  });

  const [result, setResult] = useState(null);

  const [retry, setRetry] = useState(0);

  const page =
    selection.query === query
      ? selection.page
      : 1;

  const key = JSON.stringify([
    query,
    page,
    revision,
    retry
  ]);

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function load() {
      try {
        const data = await request(
          "/expenses?" + query + "&page=" + page,
          { signal }
        );

        if (signal.aborted) {
          return;
        }

        if (
          !Number.isInteger(data.page) ||
          data.size !== Number(size) ||
          !Array.isArray(data.expenses)
        ) {
          throw new Error(
            "Check the pagination settings in the expense API."
          );
        }

        setSelection(old =>
          old.query === query &&
          old.page === data.page
            ? old
            : {
                query,
                page: data.page
              }
        );

        if (data.page !== page) {
          return;
        }

        setResult({
          key,
          data
        });
      } catch (err) {
        if (!signal.aborted) {
          setResult({
            key,
            error: err.message
          });
        }
      }
    }

    load();

    return () => {
      controller.abort();
    };
  }, [request, query, page, key, size]);

  const current =
    result?.key === key
      ? result
      : null;

  return {
    data: current?.data,
    error: current?.error,

    reload: () => {
      setRetry(value => value + 1);
    },

    go: page => {
      setSelection({
        query,
        page
      });
    }
  };
}

export default function Pagination({
  state,
  disabled = false
}) {
  const {
    size,
    changeSize,
    saveFailed
  } = useContext(PageSizeContext);

  const {
    data,
    error,
    reload,
    go
  } = state;

  const {
    page,
    last,
    total
  } = data || {};

  const start = data
    ? (page - 1) * data.size
    : 0;

  return (
    <nav
      className="pf-pages"
      aria-label="Expense pages"
    >
      <label className="pf-page-size">
        Rows per page

        <select
          value={size}
          disabled={disabled}
          onChange={event =>
            changeSize(event.target.value)
          }
        >
          {sizes.map(value => (
            <option
              key={value}
              value={value}
            >
              {value}
            </option>
          ))}
        </select>
      </label>

      {saveFailed && (
        <small role="status">
          Could not save this preference for your next visit.
        </small>
      )}

      {error ? (
        <div role="alert">
          {error}

          {" "}

          <button
            type="button"
            onClick={reload}
          >
            Retry
          </button>
        </div>
      ) : !data ? (
        <span role="status">
          Loading expenses…
        </span>
      ) : (
        <>
          <span aria-live="polite">
            {total
              ? `${start + 1}–${start + data.expenses.length} of ${total}`
              : "0 expenses"}
          </span>

          <button
            type="button"
            disabled={disabled || page <= 1}
            onClick={() => go(1)}
          >
            First
          </button>

          <button
            type="button"
            disabled={disabled || page <= 1}
            onClick={() => go(page - 1)}
          >
            Previous
          </button>

          <strong>
            Page {page} of {last}
          </strong>

          <button
            type="button"
            disabled={disabled || page >= last}
            onClick={() => go(page + 1)}
          >
            Next
          </button>

          <button
            type="button"
            disabled={disabled || page >= last}
            onClick={() => go(last)}
          >
            Last
          </button>
        </>
      )}
    </nav>
  );
}