/**
 * ProductDisplay.jsx
 *
 * Main product grid page.
 * All cart interaction and UI feedback logic from grid-container.js is
 * converted to React state and hooks here — no direct DOM queries needed.
 *
 * Key changes from the vanilla JS version:
 *  - PRODUCTS array lives in your data/products file; quantities are tracked
 *    per-product with a selectedQty state map.
 *  - CartStore calls happen inside event handlers (same logic, just React-style).
 *  - Cart badge count is kept in React state and passed to the header.
 *  - Toast notification uses a state flag + useEffect timer instead of classList.
 *  - Favourite button active state is per-product via a Set stored in state.
 */

import { useState, useCallback, useRef, useEffect } from "react";
import "./ProductDisplay.css";
import { products } from "../data/products";
import { CartStore } from "../utils/cartStore";
import { ProductDisplayHeader } from "./ProductDisplayHeader";

// ─── Star Rating Helper ──────────────────────────────────────────────────────
// Renders full, half, and empty star icons for a given numeric rating (0–5).
function StarRating({ stars }) {
  const fullStars = Math.floor(stars);
  const hasHalf = stars % 1 !== 0;
  const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);

  return (
    <>
      {Array.from({ length: fullStars }, (_, i) => (
        <i key={`full-${i}`} className="fa-solid fa-star" />
      ))}
      {hasHalf && <i className="fa-solid fa-star-half-stroke" />}
      {Array.from({ length: emptyStars }, (_, i) => (
        <i key={`empty-${i}`} className="fa-regular fa-star" />
      ))}
    </>
  );
}

// ─── Rating Count Formatter ──────────────────────────────────────────────────
// Shows "1.2k" for counts above 1000, plain number otherwise.
function formatRatingCount(count) {
  return count > 1000 ? `${count / 1000}k` : count;
}

// ─── Main Component ──────────────────────────────────────────────────────────
export function ProductDisplay() {
  // Live cart item count displayed in the header badge
  const [cartCount, setCartCount] = useState(() => CartStore.getTotalCount());

  // Set body padding for this page (header is 70px, no extra bottom padding needed)
  useEffect(() => {
    document.body.style.paddingTop = "10px";
    document.body.style.paddingBottom = "0px";
    return () => {
      document.body.style.paddingTop = "";
      document.body.style.paddingBottom = "";
    };
  }, []);

  // Per-product selected quantity  { [productId]: number }
  const [selectedQty, setSelectedQty] = useState({});

  // Per-product "Added ✓" button feedback  { [productId]: boolean }
  const [addedMap, setAddedMap] = useState({});

  // Set of product ids the user has favourited
  const [favourites, setFavourites] = useState(new Set());

  // Toast notification state
  const [toast, setToast] = useState({
    visible: false,
    exiting: false,
    message: "",
  });
  const toastTimerRef = useRef(null);

  // ── Toast helper ────────────────────────────────────────────────────────────
  // Shows the toast for ~2.8 s then hides it automatically.
  const showToast = useCallback((message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ visible: true, exiting: false, message });
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, exiting: true }));
      setTimeout(
        () => setToast({ visible: false, exiting: false, message: "" }),
        320,
      );
    }, 2800);
  }, []);

  // ── Add to Cart ─────────────────────────────────────────────────────────────
  function handleAddToCart(product) {
    const qty = selectedQty[product.id] ?? 1;

    CartStore.addItem(product, qty);
    setCartCount(CartStore.getTotalCount()); // refresh badge

    const label = qty === 1 ? "1 item" : `${qty} items`;
    showToast(`${label} — ${product.name} added to cart!`);

    // Temporarily show "Added ✓" on the button
    setAddedMap((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [product.id]: false }));
    }, 1400);
  }

  // ── Favourite Toggle ────────────────────────────────────────────────────────
  // Mirrors the vanilla JS: remove "beating" → force reflow → add "beating"
  // so the heartBeat animation replays on every click (not just the first).
  const [beatingId, setBeatingId] = useState(null);

  function handleFavourite(productId, btnRef) {
    setFavourites((prev) => {
      const next = new Set(prev);
      next.has(productId) ? next.delete(productId) : next.add(productId);
      return next;
    });
    // Replay heartBeat animation: briefly clear then re-set the beatingId
    setBeatingId(null);
    requestAnimationFrame(() => setBeatingId(productId));
    setTimeout(() => setBeatingId(null), 450);
  }

  // ── Quantity Change ─────────────────────────────────────────────────────────
  function handleQtyChange(productId, value) {
    setSelectedQty((prev) => ({ ...prev, [productId]: parseInt(value, 10) }));
  }

  return (
    <>
      <title>Luxury-Hijabi</title>

      {/* Header receives live cartCount so both desktop + mobile badges update */}
      <ProductDisplayHeader cartCount={cartCount} />

      {/* ── Product Grid ── */}
      <div className="grid-container">
        {products.map((product) => {
          const isAdded = addedMap[product.id] ?? false;
          const isFavourited = favourites.has(product.id);

          return (
            <div className="grid-item" key={product.id}>
              {/* Favourite button — toggles heart fill via .active class */}
              <button
                className={`favourite-btn${isFavourited ? " active" : ""}${beatingId === product.id ? " beating" : ""}`}
                aria-label="Add to favourites"
                onClick={() => handleFavourite(product.id)}
              >
                <i className="fa-solid fa-heart" />
              </button>

              <div className="grid-item-image-container">
                <img
                  src={product.image}
                  alt={product.name}
                  className="grid-item-image"
                />
              </div>

              <div className="grid-item-name">{product.name}</div>

              {/* Star rating + review count */}
              <div className="grid-item-rating-container">
                <div className="rating-row">
                  <div className="rating">
                    <StarRating stars={product.rating.stars} />
                  </div>
                  <span className="rating-count">
                    ({formatRatingCount(product.rating.count)})
                  </span>
                </div>
              </div>

              <div className="grid-item-price">${product.price.toFixed(2)}</div>

              {/* Quantity selector */}
              <div className="grid-item-quantity">
                <select
                  className="quantity-select"
                  value={selectedQty[product.id] ?? 1}
                  onChange={(e) => handleQtyChange(product.id, e.target.value)}
                >
                  {Array.from({ length: 10 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>

              {/* Add to Cart button — shows "Added ✓" feedback briefly */}
              <button
                className={`grid-item-button${isAdded ? " btn-added" : ""}`}
                onClick={() => handleAddToCart(product)}
              >
                {isAdded ? "Added ✓" : "Add to Cart"}
              </button>
            </div>
          );
        })}
      </div>

      {/* ── Cart Toast Notification ── */}
      <div
        className={`cart-toast${!toast.visible ? " hidden" : ""}${toast.exiting ? " cart-toast-out" : ""}`}
        id="cartToast"
      >
        <i className="fa-solid fa-circle-check" />
        <span id="cartToastMsg">{toast.message}</span>
      </div>
    </>
  );
}
