import {
  useEffect,
  useState,
} from "react";

export function useExpensePage(
  request,
  query,
  revision = 0
) {
  const [selection, setSelection] = useState({
    query,
    page: 1,
  });

  const page =
    selection.query === query
      ? selection.page
      : 1;

  const [result, setResult] = useState(null);

  const [retry, setRetry] = useState(0);

  const key = JSON.stringify([
    query,
    page,
    revision,
    retry,
  ]);

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function load() {
      try {
        const data = await request(
          "/expenses?" +
            query +
            "&page=" +
            page,
          {
            signal,
          }
        );

        if (signal.aborted) return;

        if (
          !Number.isInteger(data.page) ||
          !Array.isArray(data.expenses)
        ) {
          throw new Error(
            "Update the expense API and restart the backend."
          );
        }

        setSelection((old) =>
          old.query === query &&
          old.page === data.page
            ? old
            : {
                query,
                page: data.page,
              }
        );

        if (data.page !== page) {
          return;
        }

        setResult({
          key,
          data,
        });
      } catch (err) {
        if (!signal.aborted) {
          setResult({
            key,
            error: err.message,
          });
        }
      }
    }

    load();

    return () => controller.abort();
  }, [request, query, page, key]);

  const current =
    result?.key === key
      ? result
      : null;

  return {
    data: current?.data,

    error: current?.error,

    reload: () =>
      setRetry((n) => n + 1),

    go: (page) =>
      setSelection({
        query,
        page,
      }),
  };
}

export default function Pagination({
  state,
  disabled = false,
}) {
  const {
    data,
    error,
    reload,
    go,
  } = state;

  if (error) {
    return (
      <p role="alert">
        {error}{" "}

        <button
          type="button"
          onClick={reload}
        >
          Retry
        </button>
      </p>
    );
  }

  if (!data) {
    return (
      <p role="status">
        Loading expenses…
      </p>
    );
  }

  const {
    page,
    size,
    last,
    total,
  } = data;

  const first = (page - 1) * size + 1;

  return (
    <nav
      className="pf-pages"
      aria-label="Expense pages"
    >
      <span aria-live="polite">
        {total
          ? `${first}–${Math.min(
              page * size,
              total
            )} of ${total}`
          : "0 expenses"}
      </span>

      <button
        type="button"
        disabled={disabled || page === 1}
        onClick={() => go(1)}
      >
        First
      </button>

      <button
        type="button"
        disabled={disabled || page === 1}
        onClick={() => go(page - 1)}
      >
        Previous
      </button>

      <strong>
        Page {page} of {last}
      </strong>

      <button
        type="button"
        disabled={
          disabled || page === last
        }
        onClick={() => go(page + 1)}
      >
        Next
      </button>

      <button
        type="button"
        disabled={
          disabled || page === last
        }
        onClick={() => go(last)}
      >
        Last
      </button>
    </nav>
  );
}