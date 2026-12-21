# STRIDE – Move Beyond Limits | Project Progress

## 1. Project Overview

**STRIDE – Move Beyond Limits** is a full-stack MERN e-commerce SaaS-style platform for a premium single-brand footwear store, featuring a dedicated **Customer Storefront** and a logically separated **Seller Dashboard**.

---

## 2. Technology Stack

- **Frontend (`client/`):** React 19, Vite 8, JavaScript, Tailwind CSS v4, React Router DOM v7, Axios (`withCredentials: true`), Context API, Lucide React, Recharts *(planned for Phase 7)*.
- **Backend (`server/`):** Node.js (ESM), Express.js, MongoDB Atlas, Mongoose, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `dotenv`, `cors`.

---

## 3. API Routes Implemented

### Health & Auth
- `GET /api/health` (Public)
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`

### Products & Categories
- `GET /api/products`, `GET /api/products/:id`, `GET /api/categories` (Public)
- `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` (Seller)

### Seller Dashboard, Inventory, Orders & Customers (Seller Only)
- `GET /api/seller/overview`, `GET /api/seller/dashboard`
- `GET /api/seller/products`, `GET /api/seller/products/:id`, `PATCH /api/seller/inventory/:id`
- `GET /api/seller/categories`, `POST /api/seller/categories`, `PUT /api/seller/categories/:id`, `DELETE /api/seller/categories/:id`
- `GET /api/seller/orders`, `GET /api/seller/orders/:id`, `PATCH /api/seller/orders/:id/status`
- `GET /api/seller/customers`

### Cart, Wishlist & Customer Orders (Customer Only)
- `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:itemId`, `DELETE /api/cart/items/:itemId`, `DELETE /api/cart`
- `GET /api/wishlist`, `POST /api/wishlist/:productId`, `DELETE /api/wishlist/:productId`
- `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel`

---

## 4. Environment Variables

- `server/.env` (template: `server/.env.example`): `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `SELLER_NAME`, `SELLER_EMAIL`, `SELLER_PASSWORD`
- `client/.env` (template: `client/.env.example`): `VITE_API_BASE_URL`

---

## 5. Completed Tasks

- **Phase 1: Project Foundation** — `client/` & `server/`, Express, Mongoose connector, `/api/health`, centralized error handling.
- **Phase 2: Customer Storefront UI** — Monochrome editorial UI, `HomePage`, `ShopPage`, `CategoryPage`, `ProductDetailPage`, `WishlistPage`, `CartPage`, `QuickViewModal`, `FilterSidebar`.
- **Phase 3: Authentication & User Management** — `User` model (`bcryptjs`), HttpOnly JWT auth, `protect` + `authorizeRoles`, `npm run seed:seller`, `/login`, `/register`, `/account`, `/seller/login`.
- **Phase 4: Professional Seller Dashboard & Product Management** — `Product` & `Category` models, seller dashboard/product/category/inventory APIs & pages, storefront connected to live product APIs.
- **Phase 5: Real Shopping Cart, Wishlist & Checkout** — `Cart`, `Wishlist`, and `Order` models, `/api/cart`, `/api/wishlist`, `/api/orders` (COD with server-side pricing and stock deduction), `/checkout`, `/order-success/:id`, `/orders`, `/orders/:id`.
- **Phase 6: Seller Order Management & Customer Order Tracking**
  - Extended `Order` model with `statusHistory`, `stockRestored` idempotency flag, and `cancellation` metadata.
  - Implemented `server/utils/orderWorkflow.js` with strict status transition validation (`pending → confirmed → processing → shipped → delivered`, with `cancelled` blocked after `delivered`) and atomic once-only stock restoration (`stockRestored: false` guard + MongoDB transaction / fallback).
  - Built `/seller/orders` (`SellerOrdersPage`), `/seller/orders/:id` (`SellerOrderDetailPage`), `/seller/customers` (`SellerCustomersPage`), and `OrderStatusTimeline`.
  - Updated `SellerDashboardPage` with real order counts, non-cancelled revenue, and recent orders.
  - Added customer order cancellation (`POST /api/orders/:id/cancel`) for `pending` / `confirmed` orders and timeline tracking on `/orders/:id`.

---

## 6. Pending Phases

- **Phase 7:** Seller Analytics (Recharts), Store Settings & Final Polish

---

## 7. Known Issues / Notes

- **MongoDB Atlas Credentials Required:** `server/.env` has not been created with live `MONGODB_URI` credentials yet, so live DB order workflow, status transitions, and stock restoration remain pending live database testing.
- **Revenue Definition:** Seller dashboard revenue sums `order.total` for all orders where `orderStatus !== 'cancelled'`. Cancelled orders are excluded from revenue.
- **Minor Lint Warnings:** `oxlint` reports non-blocking React Hook / Fast Refresh warnings (0 errors; production build succeeds cleanly).

---

## 8. Exact Next Recommended Task

1. Configure `server/.env` with `MONGODB_URI`, `JWT_SECRET`, `SELLER_EMAIL`, and `SELLER_PASSWORD` and run `npm run seed:seller`.
2. Verify end-to-end order placement, seller status transitions, and cancellation stock restoration against MongoDB Atlas.
3. Proceed to **Phase 7: Seller Analytics (Recharts), Store Settings & Polish**.
