# STRIDE – Move Beyond Limits | Project Progress

## 1. Project Overview

**STRIDE – Move Beyond Limits** is a full-stack MERN e-commerce SaaS-style platform for a premium single-brand footwear store, featuring a dedicated **Customer Storefront** and a logically separated **Seller Dashboard**.

---

## 2. Technology Stack

- **Frontend (`client/`):** React 19, Vite 8, JavaScript, Tailwind CSS v4, React Router DOM v7, Axios (`withCredentials: true`), Context API, Lucide React, Recharts *(planned for Phase 6)*.
- **Backend (`server/`):** Node.js (ESM), Express.js, MongoDB Atlas, Mongoose, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `dotenv`, `cors`.

---

## 3. API Routes Implemented

### Health & Auth
- `GET /api/health` (Public)
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`

### Products, Categories & Seller Dashboard
- `GET /api/products`, `GET /api/products/:id`, `GET /api/categories`
- `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` *(Seller)*
- `GET /api/seller/overview`, `GET /api/seller/dashboard`, `GET /api/seller/products`, `GET /api/seller/products/:id`, `PATCH /api/seller/inventory/:id` *(Seller)*
- `GET /api/seller/categories`, `POST /api/seller/categories`, `PUT /api/seller/categories/:id`, `DELETE /api/seller/categories/:id` *(Seller)*

### Cart, Wishlist & Orders (Customer Protected)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/cart` | Customer | Fetch customer's persisted bag with server-calculated totals |
| `POST` | `/api/cart/items` | Customer | Add item with size/color & stock validation |
| `PATCH` | `/api/cart/items/:itemId` | Customer | Update item quantity with stock validation |
| `DELETE` | `/api/cart/items/:itemId` | Customer | Remove item from bag |
| `DELETE` | `/api/cart` | Customer | Clear bag |
| `GET` | `/api/wishlist` | Customer | Fetch customer's persisted wishlist |
| `POST` | `/api/wishlist/:productId` | Customer | Add active product to wishlist (duplicate-safe) |
| `DELETE` | `/api/wishlist/:productId` | Customer | Remove product from wishlist |
| `POST` | `/api/orders` | Customer | Place Cash on Delivery (COD) order with server-side pricing, stock deduction (transaction + atomic rollback fallback), and cart clearing |
| `GET` | `/api/orders` | Customer | List customer's own orders |
| `GET` | `/api/orders/:id` | Customer | View customer's own order detail (ownership enforced) |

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
- **Phase 5: Real Shopping Cart, Wishlist & Checkout**
  - Created `Cart`, `Wishlist`, and `Order` Mongoose models (`server/models/`).
  - Implemented customer-protected `/api/cart`, `/api/wishlist`, and `/api/orders` endpoints with server-side price/shipping calculation, size/stock validation, MongoDB transaction + safe atomic rollback fallback (`server/controllers/orderController.js`), and cart clearing on success.
  - Synced `StorefrontContext` with `/api/cart` and `/api/wishlist` for authenticated customers.
  - Built `/checkout` (`CheckoutPage`), `/order-success/:id` (`OrderSuccessPage`), `/orders` (`OrdersPage`), and `/orders/:id` (`OrderDetailPage`), and added UK size selection for moving wishlist items to bag.

---

## 6. Pending Phases

- **Phase 6:** Seller Order Management, Analytics & Polish (Seller order status updates, Recharts revenue/order charts, customer directory, store settings, end-to-end QA)

---

## 7. Known Issues / Notes

- **MongoDB Atlas Credentials Required:** `server/.env` has not been created with live `MONGODB_URI` credentials yet, so live DB cart persistence, wishlist persistence, COD order creation, and stock deduction remain pending live database testing.
- **Transaction Fallback:** `POST /api/orders` uses MongoDB ACID transactions on replica sets (MongoDB Atlas) and falls back to atomic conditional `findOneAndUpdate` + compensating stock rollback on standalone MongoDB instances (where multi-document transactions are unsupported).
- **Minor Lint Warnings:** `oxlint` reports non-blocking React Hook / Fast Refresh warnings (0 errors; production build succeeds cleanly).

---

## 8. Exact Next Recommended Task

1. Configure `server/.env` with `MONGODB_URI`, `JWT_SECRET`, `SELLER_EMAIL`, and `SELLER_PASSWORD` and run `npm run seed:seller`.
2. Verify end-to-end customer registration, cart/wishlist persistence, COD checkout, stock deduction, and order history.
3. Proceed to **Phase 6: Seller Order Management, Analytics & Polish**.
