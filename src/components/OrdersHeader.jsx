/**
 * OrdersHeader.jsx
 *
 * Orders page header.
 * Converted from static HTML + orders.js DOM manipulation to React props:
 *   - orderCount {number} – total number of placed orders shown in the badge
 *   - cartCount  {number} – live cart item count shown next to the Cart link
 */

import { Link } from "react-router";
import "./OrdersHeader.css";

export function OrdersHeader({ orderCount = 0, cartCount = 0 }) {
  const orderLabel = `${orderCount} ${orderCount === 1 ? "order" : "orders"}`;

  return (
    <header className="header">
      <div className="header-inner">
        {/* Brand logo with text fallback if the image fails to load */}
        <Link to="/" className="brand">
          <img
            src="../images/logo/Luxury-Hijabi_Brand-Logo-4.png"
            alt="Luxury Hijabi"
            className="brand-logo"
            onError={(e) => {
              e.target.style.display = "none";
              e.target.nextElementSibling.style.display = "flex";
            }}
          />
          <span className="brand-text-fallback">Luxury Hijabi</span>
        </Link>

        <div className="header-center">
          <h1 className="page-heading">Your Orders</h1>
          {/* Live order count badge — updated via prop from Orders.jsx */}
          <span className="order-count-badge" id="headerBadge">
            {orderLabel}
          </span>
        </div>

        <nav className="header-nav">
          <Link to="/checkout" className="nav-link">
            <i className="fa-solid fa-bag-shopping" />
            <span>Checkout</span>
          </Link>

          {/* Cart link shows live cart item count */}
          <Link to="/checkout" className="nav-link cart-link">
            <i className="fa-solid fa-cart-shopping" />
            <span className="cart-label">Cart</span>
            <span className="cart-count" id="cartCount">
              {cartCount}
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
