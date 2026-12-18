import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CheckCircle2,
  Crown,
  LoaderCircle,
  RefreshCw,
  X,
} from "lucide-react";

import "./premium.css";

// =========================================
// CASHFREE SDK LOADER
// =========================================

let sdkPromise;

function getCheckout() {
  if (!sdkPromise) {

    sdkPromise = new Promise((resolve, reject) => {

      // Reuse Cashfree SDK if already loaded

      if (window.Cashfree) {
        return resolve(window.Cashfree);
      }

      const script = document.createElement("script");

      script.src =
        "https://sdk.cashfree.com/js/v3/cashfree.js";

      script.async = true;

      const timer = window.setTimeout(
        fail,
        15000
      );

      function fail() {
        clearTimeout(timer);

        script.remove();

        reject(
          new Error(
            "Cashfree could not load. Check your connection and retry."
          )
        );
      }

      script.onerror = fail;

      script.onload = () => {
        clearTimeout(timer);

        if (!window.Cashfree) {
          return fail();
        }

        resolve(window.Cashfree);
      };

      document.head.appendChild(script);

    })

      .then((Cashfree) =>
        Cashfree({
          mode: "sandbox",
        })
      )

      .catch((error) => {
        sdkPromise = undefined;

        throw error;
      });
  }

  return sdkPromise;
}

// =========================================
// CHECKOUT STORAGE
// =========================================

// Keep unfinished checkout details
// separate for each user.

const storageKey = (userId) =>
  "pocketflow:checkout:" + userId;

// =========================================
// CLEAR CHECKOUT
// =========================================

export function clearCheckout(userId) {
  try {

    sessionStorage.removeItem(
      storageKey(userId)
    );

  } catch {
    // Browser storage may be unavailable.
  }
}

// =========================================
// VALIDATE ORDER
// =========================================

function validOrder(order) {
  return (
    typeof order?.orderId === "string" &&

    /^pf_[a-f0-9-]{36}$/.test(
      order.orderId
    ) &&

    typeof order.paymentSessionId === "string" &&

    order.paymentSessionId.length > 0
  );
}

// =========================================
// RESTORE UNFINISHED CHECKOUT
// =========================================

function readCheckout(userId) {
  try {

    const order = JSON.parse(
      sessionStorage.getItem(
        storageKey(userId)
      )
    );

    return validOrder(order)
      ? order
      : null;

  } catch {
    return null;
  }
}

// =========================================
// VERIFY ORDER THROUGH BACKEND
// =========================================

async function orderStatus(
  request,
  order,
  signal
) {

  const result = await request(

    "/payments/orders/" +
      encodeURIComponent(order.orderId) +
      "/verify",

    {
      method: "POST",
      body: {},
      signal,
    }

  );

  if (result?.orderId !== order.orderId) {
    throw new Error("Unexpected order.");
  }

  return result.status;
}

// =========================================
// CHECKOUT LOADING LABELS
// =========================================

const phaseLabels = {

  opening: "Opening Cashfree…",

  checkout: "Checkout open",

  checking: "Checking payment…",

};

// =========================================
// PREMIUM BUTTON COMPONENT
// =========================================

export default function PremiumButton({
  userId,
  isPremium,
  request,
  onActivated,
  disabled,
}) {

  // =========================================
  // STATE MANAGEMENT
  // =========================================

  const [order, setOrder] = useState(
    () => readCheckout(userId)
  );

  const [phase, setPhase] = useState(
    order && !isPremium
      ? "checking"
      : "idle"
  );

  const [notice, setNotice] = useState(null);

  const opening = useRef(false);

  const active = useRef(null);

  // =========================================
  // CLEANUP ON UNMOUNT
  // =========================================

  useEffect(() => {

    return () => active.current?.abort();

  }, []);

  // =========================================
  // HANDLE PREMIUM ACTIVATION
  // =========================================

  useEffect(() => {

    if (!isPremium) return;

    clearCheckout(userId);

    active.current?.abort();

    if (order) {

      setOrder(null);

      setNotice({
        type: "success",
        text: "Transaction successful",
      });

    }

    setPhase("idle");

  }, [isPremium, order, userId]);

  // =========================================
  // PAYMENT VERIFICATION
  // =========================================

  useEffect(() => {

    if (
      !order ||
      isPremium ||
      phase !== "checking"
    ) {
      return;
    }

    const controller = new AbortController();

    const { signal } = controller;

    let timer;

    async function check(attempt) {

      try {

        const status = await orderStatus(
          request,
          order,
          signal
        );

        if (signal.aborted) return;

        // =====================================
        // SUCCESSFUL OR FAILED PAYMENT
        // =====================================

        if (
          status === "SUCCESSFUL" ||
          status === "FAILED"
        ) {

          clearCheckout(userId);

          setOrder(null);

          if (status === "SUCCESSFUL") {

            setNotice({
              type: "success",
              text: "Transaction successful",
            });

            onActivated();

          } else {

            setNotice({
              type: "error",
              text: "TRANSACTION FAILED",
            });

          }

        }

        // =====================================
        // AUTOMATIC PAYMENT STATUS RETRY
        // =====================================

        else if (
          status === "PENDING" &&
          attempt < 2
        ) {

          timer = setTimeout(

            () => check(attempt + 1),

            2000

          );

          return;

        }

        // =====================================
        // PAYMENT STILL PENDING
        // =====================================

        else if (status === "PENDING") {

          setNotice({
            type: "pending",

            text:
              "Payment pending. If you paid, check again. Otherwise resume checkout.",
          });

        }

        else {

          throw new Error(
            "Unexpected payment status."
          );

        }

      } catch (error) {

        if (
          signal.aborted ||
          error.status === 401
        ) {
          return;
        }

        setNotice({

          type: "error",

          text:
            "Payment unconfirmed. Check again before paying. Order " +
            order.orderId,

        });

      }

      setPhase("idle");
    }

    timer = setTimeout(
      () => check(0),
      0
    );

    return () => {

      clearTimeout(timer);

      controller.abort();

    };

  }, [
    order,
    phase,
    isPremium,
    userId,
    request,
    onActivated,
  ]);

  // =========================================
  // OPEN CASHFREE CHECKOUT
  // =========================================

  async function openCheckout() {

    // Prevent repeated clicks

    if (
      disabled ||
      opening.current ||
      isPremium ||
      phase !== "idle"
    ) {
      return;
    }

    opening.current = true;

    const controller = new AbortController();

    const { signal } = controller;

    active.current = controller;

    setNotice(null);

    setPhase("opening");

    let checkout = order;

    try {

      // Check whether an existing payment
      // completed before resuming checkout.

      if (checkout) {

        const status = await orderStatus(
          request,
          checkout,
          signal
        );

        if (
          signal.aborted ||
          status !== "PENDING"
        ) {
          return;
        }

      }

      // Load Cashfree SDK

      const cashfree = await getCheckout();

      if (signal.aborted) return;

      // =====================================
      // CREATE PAYMENT ORDER
      // =====================================

      if (!checkout) {

        const data = await request(

          "/payments/orders",

          {
            method: "POST",
            body: {},
            signal,
          }

        );

        if (signal.aborted) return;

        if (!validOrder(data)) {

          throw new Error(
            "Checkout details are missing."
          );

        }

        checkout = {

          orderId: data.orderId,

          paymentSessionId:
            data.paymentSessionId,

        };

        setOrder(checkout);

        // Save unfinished checkout
        // for recovery after refreshing

        try {

          sessionStorage.setItem(

            storageKey(userId),

            JSON.stringify(checkout)

          );

        } catch {
          // Checkout can continue without storage.
        }

      }

      // =====================================
      // OPEN PAYMENT POPUP
      // =====================================

      setPhase("checkout");

      await cashfree.checkout({

        paymentSessionId:
          checkout.paymentSessionId,

        redirectTarget: "_modal",

      });

    } catch (error) {

      if (
        signal.aborted ||
        error.status === 401
      ) {
        return;
      }

      if (!checkout) {

        // Existing premium membership

        if (error.status === 409) {

          try {

            const profile = await request(
              "/auth/me",
              { signal }
            );

            if (
              !signal.aborted &&

              profile.user?.id === userId &&

              profile.user.isPremium === true
            ) {

              onActivated();

              return;

            }

          } catch {
            // Preserve original checkout error.
          }

        }

        setNotice({

          type: "error",

          text:
            error.message ||
            "Could not open checkout.",

        });

      }

    } finally {

      opening.current = false;

      if (!signal.aborted) {

        // Verify payment even when
        // the popup closes unexpectedly.

        setPhase(
          checkout
            ? "checking"
            : "idle"
        );

      }

    }
  }

  const busy = phase !== "idle";

  // =========================================
  // PREMIUM USER INTERFACE
  // =========================================

  return (

    <div
      className="pf-upgrade"
      aria-busy={busy}
    >

      {/* PREMIUM MEMBER BADGE */}

      {isPremium ? (

        <span className="pf-member">

          <Crown
            size={17}
            aria-hidden="true"
          />

          Premium member

        </span>

      ) : (

        <div className="pf-pay-actions">

          {/* RESUME CHECKOUT */}

          {order &&
            !busy &&
            notice?.type === "pending" && (

              <button
                type="button"
                className="pf-resume"
                disabled={disabled}
                onClick={openCheckout}
              >

                Resume checkout

              </button>

            )}

          {/* BUY PREMIUM BUTTON */}

          <button
            type="button"
            className="pf-buy"

            disabled={disabled || busy}

            onClick={
              order
                ? () => setPhase("checking")
                : openCheckout
            }
          >

            {busy ? (

              <LoaderCircle
                className="pf-spin"
                size={18}
                aria-hidden="true"
              />

            ) : order ? (

              <RefreshCw
                size={17}
                aria-hidden="true"
              />

            ) : (

              <Crown
                size={18}
                aria-hidden="true"
              />

            )}

            {busy
              ? phaseLabels[phase]

              : order
                ? "Check payment"

                : "Buy Premium Membership"}

            {!busy && !order && (

              <span className="pf-price">
                ₹99
              </span>

            )}

          </button>

        </div>

      )}

      {/* PAYMENT NOTIFICATIONS */}

      {notice && !busy && (

        <div
          className={
            "pf-pay-note pf-pay-" +
            notice.type
          }

          role={
            notice.type === "error"
              ? "alert"
              : "status"
          }
        >

          {notice.type === "success" && (

            <CheckCircle2
              size={17}
              aria-hidden="true"
            />

          )}

          <span>
            {notice.text}
          </span>

          {!order && (

            <button
              type="button"
              aria-label="Dismiss payment message"
              onClick={() => setNotice(null)}
            >

              <X
                size={16}
                aria-hidden="true"
              />

            </button>

          )}

        </div>

      )}

    </div>

  );
}