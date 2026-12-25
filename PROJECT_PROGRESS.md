# STRIDE – Move Beyond Limits | Project Progress

## 1. Project Overview

**STRIDE – Move Beyond Limits** is a full-stack MERN e-commerce SaaS-style platform for a premium single-brand footwear store, featuring a dedicated **Customer Storefront** and a logically separated **Seller Dashboard**.

---

## 2. Completed Phases

1. **Phase 1: Project Foundation** — `client/` & `server/`, Express, Mongoose connector, `/api/health`, centralized error handling.
2. **Phase 2: Customer Storefront UI** — Monochrome editorial UI, `HomePage`, `ShopPage`, `CategoryPage`, `ProductDetailPage`, `WishlistPage`, `CartPage`, `QuickViewModal`, `FilterSidebar`.
3. **Phase 3: Authentication & User Management** — `User` model (`bcryptjs`), HttpOnly JWT auth, `protect` + `authorizeRoles`, `npm run seed:seller`, `/login`, `/register`, `/account`, `/seller/login`.
4. **Phase 4: Professional Seller Dashboard & Product Management** — `Product` & `Category` models, seller dashboard/product/category/inventory APIs & pages, storefront connected to live product APIs.
5. **Phase 5: Real Shopping Cart, Wishlist & Checkout** — `Cart`, `Wishlist`, and `Order` models, `/api/cart`, `/api/wishlist`, `/api/orders` (COD with server-side pricing and stock deduction), `/checkout`, `/order-success/:id`, `/orders`, `/orders/:id`.
6. **Phase 6: Seller Order Management & Customer Order Tracking** — Order status workflow, atomic once-only stock restoration on cancellation, `/seller/orders`, `/seller/orders/:id`, `/seller/customers`, customer order timeline & cancellation.
7. **Phase 7: Final QA, Bug Fixing & Submission Readiness**
   - Escaped user-supplied search/filter strings with `escapeRegex` (`server/utils/regex.js`) across product, category, and seller controllers to prevent RegExp syntax errors.
   - Hardened `server/middleware/errorMiddleware.js` so production (`NODE_ENV=production`) suppresses stack traces and internal 500 messages.
   - Resolved all 12 `oxlint` warnings (separated `AppContext` & `StorefrontContext` values, refactored `useEffect` async fetches cleanly) → **0 warnings, 0 errors**.
   - Added `handleImageFallback` (`client/src/utils/formatters.js`) on `ProductCard` and `ProductDetailPage` for broken image URLs.
   - Created comprehensive `README.md`.
8. **Men's Footwear Only Update**
   - Locked `Product` Mongoose schema (`server/models/Product.js`) and `productController.js` / `cartController.js` / `wishlistController.js` strictly to `gender: 'Men'`; APIs reject `Women`, `Kids`, and `Unisex` payloads with HTTP `400`.
   - Added `npm run seed:mens` (`server/utils/seedMensCatalog.js`) to safely archive any non-Men's products (preserving order history) and seed only the 3 official Men's categories: `Sneakers`, `Boots`, and `Joggers`.
   - Restricted `categoryController.js` and `productController.js` so only `Sneakers`, `Boots`, and `Joggers` can be created, assigned, or returned on public APIs (legacy categories/products are deactivated/archived without deleting historical orders).
   - Updated `Navbar.jsx`, `Footer.jsx`, `HomePage.jsx`, `ShopPage.jsx`, `FilterSidebar.jsx`, `products.js`, and Seller product/category pages to display and allow only `Sneakers`, `Boots`, and `Joggers`.
9. **New Shop Design**
   - Restyled every customer and seller page in charcoal, stone and oxblood with the Barlow fonts. Design tokens and shared classes are in `client/src/index.css`; shared pieces are in `client/src/components/ui`.
   - Added 3D shoe scenes (`client/src/lib/shoe3d`, shown with `ShoeScene.jsx`). They load only when needed and fall back to the pictures in `client/public/stills`.
   - The shoe scans in `client/public/models` come from Google Scanned Objects (the credit and licence link in the footer must stay while they are used).

---

## 3. Tests Performed & Actual Results

- **Frontend Lint (`npm run lint`):** Passed — `0 warnings, 0 errors` across 57 files (`oxlint`).
- **Frontend Production Build (`npm run build`):** Passed — `dist/` generated cleanly in `902ms` (`vite build`).
- **Backend Startup & Health (`GET /api/health`):** Passed — HTTP `200` (`database.status: "not_configured"` because `server/.env` has not been created yet).
- **Protected Route Guards (without auth cookie):** Verified HTTP `401` on `/api/auth/me`, `/api/cart`, `/api/wishlist`, `POST /api/orders`, `/api/seller/dashboard`, `/api/seller/orders`, and `/api/seller/customers`.
- **Public APIs without DB:** Verified HTTP `503` with clear message on `GET /api/products` and `GET /api/categories`.
- **Frontend Routes (`http://localhost:5173`):** All 20 storefront and seller routes returned HTTP `200`.

---

## 4. Known Limitations & Remaining Setup

- **Automated order flow tests:** `npm test` in `server/` covers accounts, COD checkout, stock, seller status updates and cancellation against a temporary MongoDB. It does not replace the Atlas check below.
- **Live MongoDB Atlas Testing Pending:** `server/.env` and `client/.env` do not exist in the workspace yet. Live database tests (seller seeding, product CRUD, customer auth, cart/wishlist persistence, COD checkout, stock deduction, and cancellation stock restoration) must be executed after creating `server/.env` with your `MONGODB_URI`, `JWT_SECRET`, `SELLER_EMAIL`, and `SELLER_PASSWORD`.
