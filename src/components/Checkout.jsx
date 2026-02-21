/**
 * Checkout.jsx
 *
 * Full checkout page. All DOM-manipulation logic from checkout.js is
 * replaced with React state and hooks.
 *
 * Key conversions from checkout.js:
 *  - Cart items live in `cartItems` state; changes trigger re-renders.
 *  - deliveryOverrides is a state map { [itemId]: shippingCost } so changing
 *    a radio button instantly recalculates totals without querying the DOM.
 *  - The payment summary (totals) is derived via useMemo from cartItems +
 *    deliveryOverrides — no separate recalculate() function needed.
 *  - Success overlay, mobile drawer, and promo code all use boolean/string state.
 *  - Card delete animation is CSS-driven; we set an `isRemoving` flag per item
 *    and remove it from state after the animation duration (640ms matches original).
 *  - `setAnimated` number flips are handled by a CSS transition on the value
 *    elements (add/remove a class) rather than manual style manipulation.
 */

import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router";
import { CartStore } from "../utils/cartStore";
import { CheckoutHeader } from "./CheckoutHeader";
import "./Checkout.css";

const TAX_RATE = 0.1;

// Delivery options shared across all cards
const DELIVERY_OPTIONS = [
  { value: 0, label: "Monday, March 2", desc: "FREE Shipping" },
  { value: 4.99, label: "Tuesday, February 24", desc: "$4.99 · Shipping" },
  { value: 9.99, label: "Friday, February 20", desc: "$9.99 · Shipping" },
];

// Helper: format a number as USD currency string
function fmt(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// ─── Summary Values Component ────────────────────────────────────────────────
// Renders a single summary row value with a brief fade animation whenever
// the value changes (mimics the original setAnimated() function).
function AnimatedValue({ value }) {
  const [display, setDisplay] = useState(value);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (value === display) return;
    // Trigger fade-out → update text → fade-in
    setFading(true);
    const t = setTimeout(() => {
      setDisplay(value);
      setFading(false);
    }, 110);
    return () => clearTimeout(t);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span style={{ transition: "opacity 0.22s ease", opacity: fading ? 0 : 1 }}>
      {display}
    </span>
  );
}

// ─── Order Card ───────────────────────────────────────────────────────────────
// Renders one cart item card with delivery radio buttons and qty selector.
function OrderCard({
  item,
  selectedShipping,
  onQtyChange,
  onDeliveryChange,
  onDelete,
  isRemoving,
}) {
  // Pick which delivery label to show in the card header
  const deliveryLabel =
    DELIVERY_OPTIONS.find((o) => o.value === selectedShipping)?.label ??
    DELIVERY_OPTIONS[0].label;

  return (
    <div
      className={`order-card anim-up${isRemoving ? " card-removing" : ""}`}
      data-item-id={item.id}
    >
      {/* Card header shows the currently selected delivery date */}
      <div className="card-header">
        <i className="fa-solid fa-truck-fast" />
        <span>
          Delivery date: <strong>{deliveryLabel}</strong>
        </span>
      </div>

      <div className="card-body">
        {/* Product image */}
        <div className="prod-img-wrap">
          <img src={item.image} alt={item.name} className="prod-img" />
        </div>

        {/* Product details */}
        <div className="prod-info">
          <p className="prod-name">{item.name}</p>
          <p className="prod-price">{fmt(item.price)}</p>
          <p className="prod-meta">
            Quantity:{" "}
            {/* Quantity selector — calls CartStore.updateQty then lifts state */}
            <select
              className="qty-select"
              value={item.qty}
              onChange={(e) =>
                onQtyChange(item.id, parseInt(e.target.value, 10))
              }
            >
              {Array.from({ length: 10 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
            {/* Delete triggers a CSS exit animation before removing from state */}
            <button
              className="txt-btn delete-btn"
              onClick={() => onDelete(item.id)}
            >
              Delete
            </button>
          </p>
        </div>

        {/* Delivery radio buttons */}
        <div className="delivery-opts">
          <p className="opts-label">Choose a delivery option:</p>
          {DELIVERY_OPTIONS.map((opt) => (
            <label className="radio-row" key={opt.value}>
              <input
                type="radio"
                name={`del-${item.id}`}
                value={opt.value}
                checked={selectedShipping === opt.value}
                onChange={() => onDeliveryChange(item.id, opt.value)}
              />
              <span className="radio-dot" />
              <span className="radio-info">
                <strong>{opt.label}</strong>
                <em>{opt.desc}</em>
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Payment Summary Panel ────────────────────────────────────────────────────
// Shared summary UI used in both the desktop aside and the mobile drawer.
function SummaryPanel({ totals, onPlace, isDrawer = false }) {
  return (
    <>
      <div className="sum-row">
        <span className="sum-label">
          Items (<AnimatedValue value={String(totals.count)} />
          ):
        </span>
        <span className="sum-val">
          <AnimatedValue value={fmt(totals.items)} />
        </span>
      </div>
      <div className="sum-row">
        <span className="sum-label">Shipping &amp; handling:</span>
        <span className="sum-val">
          <AnimatedValue value={fmt(totals.shipping)} />
        </span>
      </div>
      <div className="sum-divider" />
      <div className="sum-row">
        <span className="sum-label">Total before tax:</span>
        <span className="sum-val">
          <AnimatedValue value={fmt(totals.beforeTax)} />
        </span>
      </div>
      <div className="sum-row">
        <span className="sum-label">Estimated tax (10%):</span>
        <span className="sum-val">
          <AnimatedValue value={fmt(totals.tax)} />
        </span>
      </div>
      <div className="sum-divider" />
      <div className="sum-row total-row">
        <span>Order total:</span>
        <AnimatedValue value={fmt(totals.total)} />
      </div>
      <button
        className={`place-btn${isDrawer ? " payment-drawer-place-btn" : ""}`}
        disabled={totals.count === 0}
        onClick={onPlace}
      >
        <span className="place-btn-text">Place your order</span>
        <i className="fa-solid fa-arrow-right place-btn-icon" />
      </button>
    </>
  );
}

// ─── Main Checkout Component ──────────────────────────────────────────────────
export function Checkout() {
  // Load initial cart items from localStorage via CartStore
  const [cartItems, setCartItems] = useState(() => CartStore.getItems());

  // Per-item delivery cost overrides  { [itemId]: number }
  // Initialised from each item's stored shippingCost
  const [deliveryOverrides, setDeliveryOverrides] = useState(() =>
    Object.fromEntries(
      CartStore.getItems().map((item) => [item.id, item.shippingCost ?? 0]),
    ),
  );

  // Items currently playing their exit animation before being removed
  const [removingIds, setRemovingIds] = useState(new Set());

  // UI state
  const [showOverlay, setShowOverlay] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);

  // Promo code state: null | "success" | "error"
  const [promoState, setPromoState] = useState(null);
  const [promoInput, setPromoInput] = useState("");
  const [promoPlaceholder, setPromoPlaceholder] = useState("Promo / gift code");

  // Reset button spin
  const [resetSpinning, setResetSpinning] = useState(false);

  // ── Derived totals (replaces recalculate()) ────────────────────────────────
  // Recalculated automatically whenever cartItems or deliveryOverrides change
  const totals = useMemo(() => {
    let itemsTotal = 0;
    let shippingTotal = 0;
    cartItems.forEach((item) => {
      itemsTotal += item.price * item.qty;
      shippingTotal += deliveryOverrides[item.id] ?? item.shippingCost ?? 0;
    });
    const beforeTax = itemsTotal + shippingTotal;
    const tax = beforeTax * TAX_RATE;
    return {
      count: cartItems.length,
      items: itemsTotal,
      shipping: shippingTotal,
      beforeTax,
      tax,
      total: beforeTax + tax,
      totalQty: cartItems.reduce((s, i) => s + i.qty, 0),
    };
  }, [cartItems, deliveryOverrides]);

  // ── Set body padding for this page ────────────────────────────────────────
  useEffect(() => {
    document.body.style.paddingTop = "114px";
    document.body.style.paddingBottom = "80px";
    return () => {
      document.body.style.paddingTop = "";
      document.body.style.paddingBottom = "";
    };
  }, []);

  // ── Keyboard shortcuts ─────────────────────────────────────────────────────
  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") {
        setShowOverlay(false);
        setShowDrawer(false);
        document.body.style.overflow = "";
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  // ── Lock body scroll when overlay or drawer is open ────────────────────────
  useEffect(() => {
    document.body.style.overflow = showOverlay || showDrawer ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showOverlay, showDrawer]);

  // ── Cart actions ───────────────────────────────────────────────────────────

  function handleQtyChange(id, qty) {
    CartStore.updateQty(id, qty);
    // Refresh cartItems from store to stay in sync
    setCartItems(CartStore.getItems());
  }

  function handleDeliveryChange(id, cost) {
    setDeliveryOverrides((prev) => ({ ...prev, [id]: cost }));
  }

  function handleDelete(id) {
    // Mark as removing to trigger CSS exit animation
    setRemovingIds((prev) => new Set([...prev, id]));
    // After animation (640ms), actually remove from CartStore and state
    setTimeout(() => {
      CartStore.removeItem(id);
      setCartItems(CartStore.getItems());
      setRemovingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 640);
  }

  // ── Place Order ────────────────────────────────────────────────────────────

  function handlePlaceOrder() {
    if (cartItems.length === 0) return;
    setShowOverlay(true);
    setShowDrawer(false);
  }

  function handleSuccessClose() {
    // Persist order to history then clear cart
    CartStore.placeOrder(deliveryOverrides);
    setCartItems([]);
    setDeliveryOverrides({});
    setShowOverlay(false);
  }

  // ── Promo Code ─────────────────────────────────────────────────────────────

  function handlePromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;

    if (code === "HIJABI10") {
      setPromoState("success");
      setPromoInput("");
      setPromoPlaceholder("✓ HIJABI10 applied — 10% off!");
    } else {
      setPromoState("error");
      setPromoInput("");
      setPromoPlaceholder("Invalid code — try again");
      // Reset error styling after 2.5s
      setTimeout(() => {
        setPromoState(null);
        setPromoPlaceholder("Promo / gift code");
      }, 2500);
    }
  }

  // ── Reset ──────────────────────────────────────────────────────────────────

  function handleReset() {
    setResetSpinning(true);
    setTimeout(() => location.reload(), 480);
  }

  // ── Promo input CSS class ──────────────────────────────────────────────────
  const promoInputClass =
    promoState === "success"
      ? "promo-input promo-success"
      : promoState === "error"
        ? "promo-input promo-error"
        : "promo-input";

  const isEmpty = cartItems.length === 0;

  return (
    <>
      <title>Checkout - Page</title>

      {/* Header receives live item count and the drawer toggle callback */}
      <CheckoutHeader
        itemCount={totals.totalQty}
        onToggleSummary={() => setShowDrawer(true)}
      />

      {/* ── Progress Strip ── */}
      <div className="progress-wrap">
        <div className="progress-track">
          <div className="progress-fill" />
        </div>
        <div className="progress-labels">
          <span className="prog-step done">Cart</span>
          <span className="prog-step active">Checkout</span>
          <span className="prog-step">Payment</span>
          <span className="prog-step">Confirm</span>
        </div>
      </div>

      {/* ── Main Layout ── */}
      <main className="main-layout" id="mainLayout">
        {/* LEFT: Order item cards */}
        <section className="orders-col">
          <h2 className="col-title anim-up delay-1">Review your order</h2>

          {/* Render a card for each cart item */}
          {cartItems.map((item) => (
            <OrderCard
              key={item.id}
              item={item}
              selectedShipping={
                deliveryOverrides[item.id] ?? item.shippingCost ?? 0
              }
              onQtyChange={handleQtyChange}
              onDeliveryChange={handleDeliveryChange}
              onDelete={handleDelete}
              isRemoving={removingIds.has(item.id)}
            />
          ))}

          {/* Empty state — shown when cart has no items (conditional render avoids CSS conflicts) */}
          {isEmpty && (
            <div className="co-empty-state" id="emptyState">
              <i className="fa-regular fa-bag-shopping" />
              <p>Your cart is empty.</p>
              <Link to="/" className="continue-link">
                Continue Shopping
              </Link>
            </div>
          )}
        </section>

        {/* RIGHT: Desktop payment summary */}
        <aside className="summary-col anim-up delay-5" id="summaryCol">
          <div className="summary-card">
            <h2 className="summary-title">Payment Summary</h2>

            <SummaryPanel totals={totals} onPlace={handlePlaceOrder} />

            <p className="secure-note">
              <i className="fa-solid fa-shield-halved" /> Secure &amp; encrypted
              checkout
            </p>

            {/* Promo code row */}
            <div className="promo-row">
              <input
                type="text"
                className={promoInputClass}
                placeholder={promoPlaceholder}
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handlePromo()}
                disabled={promoState === "success"}
              />
              <button
                className={`promo-btn${promoState === "success" ? " promo-btn-success" : ""}`}
                onClick={handlePromo}
                disabled={promoState === "success"}
              >
                {promoState === "success" ? "Applied ✓" : "Apply"}
              </button>
            </div>
          </div>
        </aside>
      </main>

      {/* ── Reset Button ── */}
      <button
        className={`co-reset-btn${resetSpinning ? " spinning" : ""}`}
        title="Reset cart"
        onClick={handleReset}
      >
        <i className="fa-solid fa-rotate-left" />
        <span>Reset</span>
      </button>

      {/* ── Success Overlay ── */}
      <div
        className={`overlay${showOverlay ? "" : " hidden"}`}
        id="overlay"
        onClick={(e) => e.target === e.currentTarget && setShowOverlay(false)}
      >
        <div className="success-box">
          <div className="success-ring">
            <i className="fa-solid fa-check" />
          </div>
          <h2 className="success-title">Order Placed!</h2>
          <p className="success-sub">
            Thank you for shopping with <strong>Luxury Hijabi</strong>.<br />
            Your order is on its way.
          </p>
          <button className="success-close" onClick={handleSuccessClose}>
            Continue Shopping
          </button>
        </div>
      </div>

      {/* ── Mobile Payment Summary Drawer ── */}
      <div
        className={`payment-drawer${showDrawer ? " open" : ""}`}
        id="paymentDrawer"
      >
        <div className="payment-drawer-handle" />
        <div className="payment-drawer-inner">
          <h3 className="payment-drawer-title">Payment Summary</h3>
          <SummaryPanel totals={totals} onPlace={handlePlaceOrder} isDrawer />
        </div>
      </div>

      {/* Backdrop closes the drawer when tapped */}
      <div
        className={`payment-drawer-backdrop${showDrawer ? "" : " hidden"}`}
        id="paymentDrawerBackdrop"
        onClick={() => setShowDrawer(false)}
      />
    </>
  );
}
