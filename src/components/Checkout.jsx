/**
 * Checkout.jsx  (UPDATED)
 *
 * Changes from original:
 *  - Reset button now CLEARS THE CART (removes all items) instead of reloading
 *    the page. Research shows this is standard e-commerce behavior — users who
 *    click "Reset Cart" or "Clear Cart" expect items to be removed, not the page
 *    to reload (which would just show the same items again). After clearing, the
 *    cart is empty and the user sees the empty state with a "Continue Shopping" link.
 *  - A confirmation dialog is shown before clearing (prevents accidental clearing).
 */

import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router";
import { CartStore } from "../utils/cartStore";
import { CheckoutHeader } from "./CheckoutHeader";
import "./Checkout.css";

const TAX_RATE = 0.1;

const DELIVERY_OPTIONS = [
  { value: 0, label: "Monday, March 2", desc: "FREE Shipping" },
  { value: 4.99, label: "Tuesday, February 24", desc: "$4.99 · Shipping" },
  { value: 9.99, label: "Friday, February 20", desc: "$9.99 · Shipping" },
];

function fmt(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// ─── Animated Value ───────────────────────────────────────────────────────────
function AnimatedValue({ value }) {
  const [display, setDisplay] = useState(value);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (value === display) return;
    setFading(true);
    const t = setTimeout(() => {
      setDisplay(value);
      setFading(false);
    }, 110);
    return () => clearTimeout(t);
  }, [value]); // eslint-disable-line

  return (
    <span style={{ transition: "opacity 0.22s ease", opacity: fading ? 0 : 1 }}>
      {display}
    </span>
  );
}

// ─── Order Card ───────────────────────────────────────────────────────────────
function OrderCard({
  item,
  selectedShipping,
  onQtyChange,
  onDeliveryChange,
  onDelete,
  isRemoving,
}) {
  const deliveryLabel =
    DELIVERY_OPTIONS.find((o) => o.value === selectedShipping)?.label ??
    DELIVERY_OPTIONS[0].label;

  return (
    <div
      className={`order-card anim-up${isRemoving ? " card-removing" : ""}`}
      data-item-id={item.id}
    >
      <div className="card-header">
        <i className="fa-solid fa-truck-fast" />
        <span>
          Delivery date: <strong>{deliveryLabel}</strong>
        </span>
      </div>

      <div className="card-body">
        <div className="prod-img-wrap">
          <img src={item.image} alt={item.name} className="prod-img" />
        </div>

        <div className="prod-info">
          <p className="prod-name">{item.name}</p>
          <p className="prod-price">{fmt(item.price)}</p>
          <p className="prod-meta">
            Quantity:{" "}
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
            <button
              className="txt-btn delete-btn"
              onClick={() => onDelete(item.id)}
            >
              Delete
            </button>
          </p>
        </div>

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

// ─── Confirm Clear Dialog ─────────────────────────────────────────────────────
// A simple modal asking the user to confirm before clearing the cart.
function ConfirmClearDialog({ onConfirm, onCancel }) {
  return (
    <div
      className="overlay"
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div className="success-box">
        <div
          className="success-ring"
          style={{ background: "linear-gradient(135deg, #b94040, #7a2020)" }}
        >
          <i className="fa-solid fa-trash" />
        </div>
        <h2 className="success-title">Clear Cart?</h2>
        <p className="success-sub">
          This will remove all items from your cart. This action cannot be
          undone.
        </p>
        <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
          <button
            className="success-close"
            style={{ background: "#b94040" }}
            onClick={onConfirm}
          >
            Yes, Clear Cart
          </button>
          <button className="success-close" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Checkout Component ──────────────────────────────────────────────────
export function Checkout() {
  const [cartItems, setCartItems] = useState(() => CartStore.getItems());

  const [deliveryOverrides, setDeliveryOverrides] = useState(() =>
    Object.fromEntries(
      CartStore.getItems().map((item) => [item.id, item.shippingCost ?? 0]),
    ),
  );

  const [removingIds, setRemovingIds] = useState(new Set());

  const [showOverlay, setShowOverlay] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);

  // NEW: controls the "confirm clear cart" dialog
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const [promoState, setPromoState] = useState(null);
  const [promoInput, setPromoInput] = useState("");
  const [promoPlaceholder, setPromoPlaceholder] = useState("Promo / gift code");
  const [resetSpinning, setResetSpinning] = useState(false);

  // ── Body padding ──────────────────────────────────────────────────────────
  useEffect(() => {
    document.body.style.paddingTop = "114px";
    return () => {
      document.body.style.paddingTop = "";
    };
  }, []);

  // ── Derived totals (memo avoids recalculating on unrelated renders) ────────
  const totals = useMemo(() => {
    const count = cartItems.reduce((s, i) => s + i.qty, 0);
    const items = cartItems.reduce((s, i) => s + i.price * i.qty, 0);
    const shipping = cartItems.reduce(
      (s, i) => s + (deliveryOverrides[i.id] ?? i.shippingCost ?? 0),
      0,
    );
    const beforeTax = items + shipping;
    const tax = beforeTax * TAX_RATE;
    const total = beforeTax + tax;
    return { count, items, shipping, beforeTax, tax, total, totalQty: count };
  }, [cartItems, deliveryOverrides]);

  // ── Lock body scroll ──────────────────────────────────────────────────────
  useEffect(() => {
    document.body.style.overflow =
      showOverlay || showDrawer || showClearConfirm ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showOverlay, showDrawer, showClearConfirm]);

  // ── Cart actions ──────────────────────────────────────────────────────────

  function handleQtyChange(id, qty) {
    CartStore.updateQty(id, qty);
    setCartItems(CartStore.getItems());
  }

  function handleDeliveryChange(id, cost) {
    setDeliveryOverrides((prev) => ({ ...prev, [id]: cost }));
  }

  function handleDelete(id) {
    setRemovingIds((prev) => new Set([...prev, id]));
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
      setTimeout(() => {
        setPromoState(null);
        setPromoPlaceholder("Promo / gift code");
      }, 2500);
    }
  }

  // ── Reset / Clear Cart ─────────────────────────────────────────────────────
  /*
   * E-commerce best practice: the Reset/Clear Cart button should remove ALL
   * items from the cart rather than simply reloading the page.
   * Reloading the page would be confusing since all the same items would still
   * be there. Clearing the cart gives the user a genuine fresh start, which is
   * what "reset" means in a shopping context (like clearing a shopping basket).
   *
   * We show a confirmation dialog first to prevent accidental clearing.
   */
  function handleResetClick() {
    if (cartItems.length === 0) return; // nothing to clear
    setShowClearConfirm(true);
  }

  function handleConfirmClear() {
    setResetSpinning(true);
    setShowClearConfirm(false);

    // Brief spin animation, then clear
    setTimeout(() => {
      CartStore.clear();
      setCartItems([]);
      setDeliveryOverrides({});
      setPromoState(null);
      setPromoInput("");
      setPromoPlaceholder("Promo / gift code");
      setResetSpinning(false);
    }, 480);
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
        <section className="orders-col">
          <h2 className="col-title anim-up delay-1">Review your order</h2>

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

        <aside className="summary-col anim-up delay-5" id="summaryCol">
          <div className="summary-card">
            <h2 className="summary-title">Payment Summary</h2>
            <SummaryPanel totals={totals} onPlace={handlePlaceOrder} />
            <p className="secure-note">
              <i className="fa-solid fa-shield-halved" /> Secure &amp; encrypted
              checkout
            </p>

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

      {/* ── Reset / Clear Cart Button ── */}
      {/* Only shown when cart has items — no point clearing an already empty cart */}
      {!isEmpty && (
        <button
          className={`co-reset-btn${resetSpinning ? " spinning" : ""}`}
          title="Clear all items from cart"
          onClick={handleResetClick}
        >
          <i className="fa-solid fa-rotate-left" />
          <span>Clear Cart</span>
        </button>
      )}

      {/* ── Confirm Clear Dialog ── */}
      {showClearConfirm && (
        <ConfirmClearDialog
          onConfirm={handleConfirmClear}
          onCancel={() => setShowClearConfirm(false)}
        />
      )}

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

      <div
        className={`payment-drawer-backdrop${showDrawer ? "" : " hidden"}`}
        id="paymentDrawerBackdrop"
        onClick={() => setShowDrawer(false)}
      />
    </>
  );
}
