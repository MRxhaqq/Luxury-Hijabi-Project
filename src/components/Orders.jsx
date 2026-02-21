/**
 * Orders.jsx
 *
 * Orders history page. All DOM-manipulation logic from orders.js is
 * replaced with React state and hooks.
 *
 * Key conversions from orders.js:
 *  - orders are read from CartStore.getOrders() into component state on mount.
 *  - buildOrderGroup() becomes the <OrderGroup> React component — no innerHTML.
 *  - Track overlay open/close is a boolean state (showTrack) instead of classList.
 *  - "Add to Cart" button calls CartStore.addItem() and lifts cartCount state.
 *  - Toast notification uses state + useEffect timer (same pattern as ProductDisplay).
 *  - IntersectionObserver for scroll-triggered entrance animations is replaced by
 *    CSS animation classes applied directly — simpler and sufficient.
 *  - onerror on the img tag uses the React onError prop (camelCase).
 *  - The stray semicolon after </header> in OrdersHeader.jsx is noted and fixed there.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router";
import { CartStore } from "../utils/cartStore";
import { OrdersHeader } from "./OrdersHeader";
import "./Orders.css";

// Helper: format a number as a USD currency string
function fmt(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// ─── Single Order Item Row ────────────────────────────────────────────────────
// Renders one product within an order group.
function OrderItem({ item, onAddToCart, onTrack }) {
  const [clicked, setClicked] = useState(false);

  function handleAddToCart() {
    onAddToCart(item);
    // Brief visual feedback on the button (matches original btn-clicked animation)
    setClicked(true);
    setTimeout(() => setClicked(false), 180);
  }

  return (
    <div className="order-item">
      <div className="item-img-wrap">
        <img
          src={item.image}
          alt={item.name}
          className="item-img"
          // Fallback placeholder if the product image fails to load
          onError={(e) => {
            e.target.src =
              "https://placehold.co/110x110/f8f3ec/5a3626?text=Item";
          }}
        />
      </div>

      <div className="item-info">
        <p className="item-name">{item.name}</p>

        {/* Delivery date for this item */}
        <p className="item-arriving">
          <i className="fa-solid fa-truck-fast" />
          Arriving on: <strong>{item.deliveryDate || "Monday, March 2"}</strong>
        </p>

        <p className="item-qty">
          Quantity: <strong>{item.qty}</strong>
        </p>

        {/* Re-adds this item to the cart with qty 1 */}
        <button
          className={`btn-add-cart${clicked ? " btn-clicked" : ""}`}
          onClick={handleAddToCart}
        >
          <i className="fa-solid fa-cart-plus" />
          <span>Add to Cart</span>
        </button>
      </div>

      <div className="item-actions">
        {/* Track button — opens the tracking overlay */}
        <button className="btn-track" onClick={onTrack}>
          <i className="fa-solid fa-location-dot" /> Track package
        </button>
      </div>
    </div>
  );
}

// ─── Order Group ──────────────────────────────────────────────────────────────
// Renders the meta row (date, total, id) and all items for one placed order.
// Replaces buildOrderGroup() in orders.js.
function OrderGroup({ order, animClass, onAddToCart, onTrack }) {
  return (
    <div className={`order-group ${animClass}`}>
      {/* Order metadata row */}
      <div className="order-meta">
        <div className="order-meta-item">
          <span className="meta-label">Order Placed:</span>
          <span className="meta-value">{order.datePlaced}</span>
        </div>
        <div className="order-meta-item">
          <span className="meta-label">Total:</span>
          <span className="meta-value meta-total">{fmt(order.total)}</span>
        </div>
        <div className="order-meta-item order-meta-id">
          <span className="meta-label">Order ID:</span>
          <span className="meta-value meta-id">{order.id}</span>
        </div>
      </div>

      {/* One row per product in this order */}
      {order.items.map((item) => (
        <OrderItem
          key={item.id + order.id}
          item={item}
          onAddToCart={onAddToCart}
          onTrack={onTrack}
        />
      ))}
    </div>
  );
}

// Animation delay classes cycled across order groups (matches original JS)
const DELAY_CLASSES = ["anim-up delay-2", "anim-up delay-3", "anim-up delay-4"];

// ─── Main Orders Component ────────────────────────────────────────────────────
export function Orders() {
  // All placed orders loaded from CartStore / localStorage
  const [orders, setOrders] = useState(() => CartStore.getOrders());

  // Live cart count for the header badge
  const [cartCount, setCartCount] = useState(() => CartStore.getTotalCount());

  // Track overlay visibility
  const [showTrack, setShowTrack] = useState(false);

  // Toast notification: { visible, message }
  const [toast, setToast] = useState({
    visible: false,
    exiting: false,
    message: "",
  });

  // Reset button spin
  const [resetSpinning, setResetSpinning] = useState(false);

  // ── Set body padding for this page ────────────────────────────────────────
  useEffect(() => {
    document.body.style.paddingTop = "88px";
    document.body.style.paddingBottom = "88px";
    return () => {
      document.body.style.paddingTop = "";
      document.body.style.paddingBottom = "";
    };
  }, []);

  // ── Toast helper ────────────────────────────────────────────────────────────
  const showToast = useCallback((message) => {
    setToast({ visible: true, message });
    setTimeout(() => setToast({ visible: false, message: "" }), 2800);
  }, []);

  // ── Keyboard: Escape closes the track overlay ───────────────────────────────
  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") setShowTrack(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  // ── Lock body scroll while track overlay is open ────────────────────────────
  useEffect(() => {
    document.body.style.overflow = showTrack ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showTrack]);

  // ── Add to Cart from order history ─────────────────────────────────────────
  function handleAddToCart(item) {
    CartStore.addItem(
      {
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
        deliveryDate: item.deliveryDate,
        shippingCost: item.shippingCost ?? 0,
      },
      1,
    );
    const newCount = CartStore.getTotalCount();
    setCartCount(newCount);
    showToast(`${item.name} added to cart!`);
  }

  // ── Reset ───────────────────────────────────────────────────────────────────
  function handleReset() {
    setResetSpinning(true);
    setTimeout(() => location.reload(), 480);
  }

  const isEmpty = orders.length === 0;

  return (
    <>
      <title>Orders - Page</title>

      {/* Header receives live order + cart counts */}
      <OrdersHeader orderCount={orders.length} cartCount={cartCount} />

      <main className="main-wrap">
        <div className="orders-container">
          <h2 className="section-title anim-up delay-1">Your Orders</h2>

          {/* Render one group per placed order */}
          {orders.map((order, i) => (
            <OrderGroup
              key={order.id}
              order={order}
              // Cycle through delay classes so groups stagger on entry
              animClass={DELAY_CLASSES[Math.min(i, DELAY_CLASSES.length - 1)]}
              onAddToCart={handleAddToCart}
              onTrack={() => setShowTrack(true)}
            />
          ))}

          {/* Empty state — visible when there are no placed orders */}
          <div
            className={`empty-state${isEmpty ? "" : " hidden"}`}
            id="emptyState"
          >
            <i className="fa-regular fa-bag-shopping" />
            <p>You have no orders yet.</p>
            <Link to="/" className="continue-link">
              Start Shopping
            </Link>
          </div>
        </div>
      </main>

      {/* ── Reset Button ── */}
      <button
        className={`reset-btn${resetSpinning ? " spinning" : ""}`}
        title="Reset page"
        onClick={handleReset}
      >
        <i className="fa-solid fa-rotate-left" />
        <span>Reset</span>
      </button>

      {/* ── Track Package Overlay ── */}
      <div
        className={`overlay${showTrack ? "" : " hidden"}`}
        id="trackOverlay"
        onClick={(e) => e.target === e.currentTarget && setShowTrack(false)}
      >
        <div className="track-box">
          {/* Close button in the top corner */}
          <button
            className="track-close"
            aria-label="Close"
            onClick={() => setShowTrack(false)}
          >
            <i className="fa-solid fa-xmark" />
          </button>

          <div className="track-icon-wrap">
            <i className="fa-solid fa-truck-fast" />
          </div>
          <h2 className="track-title">Tracking Your Package</h2>
          <p className="track-sub">Your order is on its way!</p>

          {/* Static tracking steps — could be made dynamic with real data */}
          <div className="track-steps">
            <div className="track-step done">
              <div className="track-dot">
                <i className="fa-solid fa-check" />
              </div>
              <div className="track-step-info">
                <strong>Order Confirmed</strong>
                <span>February 19, 2026</span>
              </div>
            </div>
            <div className="track-step done">
              <div className="track-dot">
                <i className="fa-solid fa-check" />
              </div>
              <div className="track-step-info">
                <strong>Shipped</strong>
                <span>February 20, 2026</span>
              </div>
            </div>
            <div className="track-step active">
              <div className="track-dot">
                <i className="fa-solid fa-truck" />
              </div>
              <div className="track-step-info">
                <strong>Out for Delivery</strong>
                <span>Estimated: February 24, 2026</span>
              </div>
            </div>
            <div className="track-step">
              <div className="track-dot">
                <i className="fa-solid fa-house" />
              </div>
              <div className="track-step-info">
                <strong>Delivered</strong>
                <span>Pending</span>
              </div>
            </div>
          </div>

          <button className="track-dismiss" onClick={() => setShowTrack(false)}>
            <span>Close</span>
          </button>
        </div>
      </div>

      {/* ── Cart Toast Notification ── */}
      <div
        className={`cart-toast${!toast.visible ? " hidden" : ""}${toast.exiting ? " toast-out" : ""}`}
        id="cartToast"
      >
        <i className="fa-solid fa-circle-check" />
        <span id="cartToastMsg">{toast.message}</span>
      </div>
    </>
  );
}
