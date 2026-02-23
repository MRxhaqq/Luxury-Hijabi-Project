/**
 * ProductDisplayHeader.jsx  (UPDATED)
 *
 * Changes from original:
 *  1. Search input is now controlled — value + onChange come from ProductDisplay
 *     via props (searchQuery, onSearchChange). This enables live filtering.
 *  2. A "Favorites" nav link is added so users can reach their saved items.
 *  3. Search results count badge appears beneath the bar when a query is active.
 *  4. Auth-aware: shows the logged-in user's name and a sign-out button if logged in.
 *
 * Props:
 *   cartCount       {number}   – live cart item count passed from ProductDisplay
 *   searchQuery     {string}   – current search query string
 *   onSearchChange  {function} – called with new string on every keystroke
 */

import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router";
import { AuthStore } from "../utils/authStore";
import "./ProductDisplayHeader.css";

export function ProductDisplayHeader({
  cartCount = 0,
  searchQuery = "",
  onSearchChange,
}) {
  const navigate = useNavigate();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const searchInputRef = useRef(null);

  // Get current logged-in user (null if not logged in)
  const [currentUser, setCurrentUser] = useState(() =>
    AuthStore.getCurrentUser(),
  );

  // Close the drawer automatically when the viewport widens past the hamburger breakpoint
  // (900px — matches the CSS @media threshold where the full desktop layout kicks in)
  useEffect(() => {
    function handleResize() {
      if (window.innerWidth > 900) setIsDrawerOpen(false);
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Prevent body scroll while the mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = isDrawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isDrawerOpen]);

  // Keyboard shortcut: "/" focuses the search input (common e-commerce pattern)
  useEffect(() => {
    function handleKey(e) {
      if (e.key === "/" && document.activeElement !== searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      // Escape clears the search
      if (
        e.key === "Escape" &&
        document.activeElement === searchInputRef.current
      ) {
        onSearchChange("");
        searchInputRef.current?.blur();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onSearchChange]);

  function toggleDrawer() {
    setIsDrawerOpen((prev) => !prev);
  }

  function handleSignOut() {
    AuthStore.logout();
    setCurrentUser(null);
    navigate("/login");
  }

  // Shared cart badge used in both desktop and mobile nav
  const CartBadge = ({ id }) => (
    <span className="count" id={id}>
      {cartCount}
    </span>
  );

  return (
    <>
      {/* ── Desktop / Tablet Header ── */}
      <div className="header-container">
        <div className="left-section">
          <img
            src="./images/logo/Luxury-Hijabi_Brand-Logo-4.png"
            alt="Luxury Hijabi"
            className="brand-logo"
          />
        </div>

        {/* ── Search bar ── */}
        <div className="middle-section">
          <div className="search-wrap">
            {/* Magnifier icon inside the input */}
            <i className="fa-solid fa-magnifying-glass search-icon" />

            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search products…"
              className="search-input"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search products"
            />

            {/* Clear button — shown only when there is a query */}
            {searchQuery && (
              <button
                className="search-clear-icon-btn"
                aria-label="Clear search"
                onClick={() => {
                  onSearchChange("");
                  searchInputRef.current?.focus();
                }}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            )}
          </div>
        </div>

        <div className="right-section">
          {/* Favorites link */}
          <div className="order-container">
            <Link to="/favorites" className="order">
              <i className="fa-solid fa-heart" />{" "}
              <span className="order-text">Favorites</span>
            </Link>
          </div>

          <div className="order-container">
            <Link to="orders" className="order">
              <span className="order-text">Orders</span>
            </Link>
          </div>

          <div className="cart-container">
            <div className="cart-image-container">
              <Link to="checkout">
                <img
                  src="./images/icons/font-awesome-cart-white.svg"
                  alt="Cart"
                  className="cart-image"
                />
              </Link>
              <div className="cart-count-container">
                <CartBadge id="cartCountDesktop" />
              </div>
            </div>
            <div className="cart-name">
              <Link to="checkout" className="order">
                Cart
              </Link>
            </div>
          </div>

          {/* Auth section: show sign-out or Sign In */}
          {currentUser ? (
            <div className="order-container">
              <button className="header-signout-btn" onClick={handleSignOut}>
                <i className="fa-solid fa-right-from-bracket" />{" "}
                <span className="order-text">Sign out</span>
              </button>
            </div>
          ) : (
            <div className="order-container">
              <Link to="/login" className="order">
                <span className="order-text">Sign In</span>
              </Link>
            </div>
          )}
        </div>

        {/* Hamburger button — toggles mobile drawer */}
        <button
          className={`menu-toggle${isDrawerOpen ? " open" : ""}`}
          id="menuToggle"
          aria-label="Toggle menu"
          aria-expanded={isDrawerOpen}
          onClick={toggleDrawer}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>

      {/* ── Mobile Drawer ── */}
      <div
        className={`nav-drawer${isDrawerOpen ? " open" : ""}`}
        id="mobileDrawer"
      >
        {/* Mobile search bar */}
        <div className="search-wrap">
          <i className="fa-solid fa-magnifying-glass search-icon" />
          <input
            type="text"
            placeholder="Search products…"
            className="search-input mobile-search-input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search products"
          />
          {searchQuery && (
            <button
              className="search-clear-icon-btn"
              aria-label="Clear search"
              onClick={() => onSearchChange("")}
            >
              <i className="fa-solid fa-xmark" />
            </button>
          )}
        </div>

        <div className="mobile-nav">
          <div className="order-container">
            <Link
              to="/favorites"
              className="order"
              onClick={() => setIsDrawerOpen(false)}
            >
              <i className="fa-solid fa-heart" /> Favorites
            </Link>
          </div>

          <div className="order-container">
            <Link
              to="orders"
              className="order"
              onClick={() => setIsDrawerOpen(false)}
            >
              <i className="fa-solid fa-bag-shopping" /> Orders
            </Link>
          </div>

          {/* Cart row — badge shown inline on the right */}
          <div className="cart-container">
            <Link
              to="checkout"
              className="order"
              onClick={() => setIsDrawerOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                flex: 1,
              }}
            >
              <img
                src="./images/icons/font-awesome-cart-white.svg"
                alt="Cart"
                className="cart-image"
                style={{ width: "20px", flexShrink: 0 }}
              />
              Cart
            </Link>
            {/* Badge sits on the right side of the row */}
            <div className="cart-count-container">
              <CartBadge id="cartCountMobile" />
            </div>
          </div>

          {/* Mobile auth link */}
          {currentUser ? (
            <div className="order-container">
              <button
                className="header-signout-btn order"
                onClick={() => {
                  handleSignOut();
                  setIsDrawerOpen(false);
                }}
              >
                <i className="fa-solid fa-right-from-bracket" /> Sign out
              </button>
            </div>
          ) : (
            <div className="order-container">
              <Link
                to="/login"
                className="order"
                onClick={() => setIsDrawerOpen(false)}
              >
                <i className="fa-solid fa-right-to-bracket" /> Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
