/**
 * ProductDisplay.jsx  (UPDATED)
 *
 * Changes from original:
 *  1. Search: products are filtered by a search query string lifted from the header.
 *  2. Auth guard: "Add to Cart" redirects to /login?reason=cart if not logged in.
 *  3. Auth guard: favorite toggle redirects to /login?reason=favorites if not logged in.
 *  4. FavoritesStore: favorites are persisted per-user via favoritesStore.
 *  5. Favorites header link added to ProductDisplayHeader via prop.
 */

import { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router";
import "./ProductDisplay.css";
import { products } from "../data/products";
import { CartStore } from "../utils/cartStore";
import { AuthStore } from "../utils/authStore";
import { FavoritesStore } from "../utils/favoritesStore";
import { ProductDisplayHeader } from "./ProductDisplayHeader";

// ─── Star Rating Helper ──────────────────────────────────────────────────────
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

function formatRatingCount(count) {
  return count > 1000 ? `${count / 1000}k` : count;
}

// ─── Main Component ──────────────────────────────────────────────────────────
export function ProductDisplay() {
  const navigate = useNavigate();

  // Live cart item count displayed in the header badge
  const [cartCount, setCartCount] = useState(() => CartStore.getTotalCount());

  // Search query — lifted up from the header component
  const [searchQuery, setSearchQuery] = useState("");

  // Set body padding for this page
  useEffect(() => {
    document.body.style.paddingTop = "10px";
    document.body.style.paddingBottom = "0px";
    return () => {
      document.body.style.paddingTop = "";
      document.body.style.paddingBottom = "";
    };
  }, []);

  // Per-product selected quantity { [productId]: number }
  const [selectedQty, setSelectedQty] = useState({});

  // Per-product "Added ✓" button feedback { [productId]: boolean }
  const [addedMap, setAddedMap] = useState({});

  // Favorites set — initialized from FavoritesStore (per-user, persisted)
  const [favourites, setFavourites] = useState(() => {
    const items = FavoritesStore.getItems();
    return new Set(items.map((i) => i.id));
  });

  // Toast notification state
  const [toast, setToast] = useState({
    visible: false,
    exiting: false,
    message: "",
  });
  const toastTimerRef = useRef(null);

  // ── Toast helper ─────────────────────────────────────────────────────────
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

  // ── Add to Cart (auth-guarded) ───────────────────────────────────────────
  function handleAddToCart(product) {
    // If user is not logged in, redirect to login with context
    if (!AuthStore.isLoggedIn()) {
      navigate(`/login?redirect=${encodeURIComponent("/")}&reason=cart`);
      return;
    }

    const qty = selectedQty[product.id] ?? 1;
    CartStore.addItem(product, qty);
    setCartCount(CartStore.getTotalCount());

    const label = qty === 1 ? "1 item" : `${qty} items`;
    showToast(`${label} — ${product.name} added to cart!`);

    // Temporarily show "Added ✓" on the button
    setAddedMap((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [product.id]: false }));
    }, 1400);
  }

  // ── Favourite Toggle (auth-guarded) ──────────────────────────────────────
  const [beatingId, setBeatingId] = useState(null);

  function handleFavourite(product) {
    // If user is not logged in, redirect to login with context
    if (!AuthStore.isLoggedIn()) {
      navigate(`/login?redirect=${encodeURIComponent("/")}&reason=favorites`);
      return;
    }

    // Toggle in FavoritesStore and update local state
    const wasAdded = FavoritesStore.toggle(product);

    setFavourites((prev) => {
      const next = new Set(prev);
      wasAdded ? next.add(product.id) : next.delete(product.id);
      return next;
    });

    // Replay heartBeat animation
    setBeatingId(null);
    requestAnimationFrame(() => setBeatingId(product.id));
    setTimeout(() => setBeatingId(null), 450);

    showToast(
      wasAdded
        ? `${product.name} added to favorites!`
        : `${product.name} removed from favorites.`,
    );
  }

  // ── Quantity Change ───────────────────────────────────────────────────────
  function handleQtyChange(productId, value) {
    setSelectedQty((prev) => ({ ...prev, [productId]: parseInt(value, 10) }));
  }

  // ── Search Filtering ──────────────────────────────────────────────────────
  // Filter products by name matching the search query (case-insensitive).
  // If the query is empty, all products are shown.
  const filteredProducts = searchQuery.trim()
    ? products.filter((p) =>
        p.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      )
    : products;

  return (
    <>
      <title>Luxury-Hijabi</title>

      {/* Header receives cartCount and the search query updater */}
      <ProductDisplayHeader
        cartCount={cartCount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* ── Product Grid ── */}
      <div className="grid-container">
        {filteredProducts.length > 0 ? (
          filteredProducts.map((product) => {
            const isAdded = addedMap[product.id] ?? false;
            const isFavourited = favourites.has(product.id);

            return (
              <div className="grid-item" key={product.id}>
                {/* Favourite button */}
                <button
                  className={`favourite-btn${isFavourited ? " active" : ""}${beatingId === product.id ? " beating" : ""}`}
                  aria-label={
                    isFavourited
                      ? "Remove from favourites"
                      : "Add to favourites"
                  }
                  onClick={() => handleFavourite(product)}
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

                <div className="grid-item-price">
                  ${product.price.toFixed(2)}
                </div>

                <div className="grid-item-quantity">
                  <select
                    className="quantity-select"
                    value={selectedQty[product.id] ?? 1}
                    onChange={(e) =>
                      handleQtyChange(product.id, e.target.value)
                    }
                  >
                    {Array.from({ length: 10 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {i + 1}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  className={`grid-item-button${isAdded ? " btn-added" : ""}`}
                  onClick={() => handleAddToCart(product)}
                >
                  {isAdded ? "Added ✓" : "Add to Cart"}
                </button>
              </div>
            );
          })
        ) : (
          /* No search results state */
          <div className="search-empty-state">
            <i className="fa-solid fa-magnifying-glass" />
            <p>
              No products found for "<strong>{searchQuery}</strong>"
            </p>
            <button
              className="search-clear-btn"
              onClick={() => setSearchQuery("")}
            >
              Clear Search
            </button>
          </div>
        )}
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
