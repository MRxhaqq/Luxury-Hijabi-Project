/**
 * ProductDisplayHeader.jsx
 *
 * Header component with desktop nav and mobile drawer.
 * The mobile drawer toggle logic from header.js is now handled
 * with React state (isDrawerOpen) instead of direct DOM manipulation.
 *
 * Props:
 *   cartCount {number} – live cart item count passed down from ProductDisplay
 */

import { useState, useEffect } from "react";
import { Link } from "react-router";
import "./ProductDisplayHeader.css";

export function ProductDisplayHeader({ cartCount = 0 }) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Close the drawer automatically when the viewport widens past mobile breakpoint
  useEffect(() => {
    function handleResize() {
      if (window.innerWidth > 650) {
        setIsDrawerOpen(false);
      }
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

  function toggleDrawer() {
    setIsDrawerOpen((prev) => !prev);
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

        <div className="middle-section">
          <input type="text" placeholder="Search" className="search-input" />
        </div>

        <div className="right-section">
          <div className="order-container">
            <Link to="orders" className="order">
              Orders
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
        </div>

        {/* Hamburger button — toggles mobile drawer via React state */}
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
        <input
          type="text"
          placeholder="Search"
          className="search-input mobile-search-input"
        />

        <div className="mobile-nav">
          <div className="order-container">
            <Link
              to="orders"
              className="order"
              onClick={() => setIsDrawerOpen(false)}
            >
              Orders
            </Link>
          </div>

          <div className="cart-container">
            <div className="cart-image-container">
              <Link to="checkout" onClick={() => setIsDrawerOpen(false)}>
                <img
                  src="./images/icons/font-awesome-cart-white.svg"
                  alt="Cart"
                  className="cart-image"
                />
              </Link>
              <div className="cart-count-container">
                <CartBadge id="cartCountMobile" />
              </div>
            </div>
            <div className="cart-name">
              <Link
                to="checkout"
                onClick={() => setIsDrawerOpen(false)}
                className="order"
              >
                Cart
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
