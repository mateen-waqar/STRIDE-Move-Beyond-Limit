# STRIDE – Move Beyond Limits | Project Progress

## 1. Project Overview

**STRIDE – Move Beyond Limits** is a full-stack MERN e-commerce SaaS-style platform for a premium single-brand footwear store, featuring a dedicated **Customer Storefront** and a logically separated **Seller Dashboard**.

The project is built phase-by-phase with clean, modular architecture, real backend persistence (MongoDB Atlas via Mongoose), and a modern minimal aesthetic (black, off-white, and neutral grey).

---

## 2. Technology Stack

### Frontend (`client/`)
- **React 19** with **Vite 8**
- **JavaScript (ES Modules)**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router DOM v7**
- **Axios** (`withCredentials: true` for HttpOnly cookies)
- **Context API** (`AuthContext`, `StorefrontContext`, `AppContext`)
- **Lucide React**
- **Recharts** *(planned for analytics phase)*

### Backend (`server/`)
- **Node.js** (ES Modules)
- **Express.js**
- **MongoDB Atlas** & **Mongoose**
- **bcryptjs** (password hashing)
- **jsonwebtoken** (JWT in HttpOnly cookies)
- **cookie-parser**, **dotenv**, **cors**

---

## 3. Folder Structure

```text
STRIDE-Move Beyond Limit/
├── .gitignore
├── PROJECT_PROGRESS.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── FilterSidebar.jsx
│       │   ├── Footer.jsx
│       │   ├── Navbar.jsx
│       │   ├── ProductCard.jsx
│       │   ├── ProtectedRoute.jsx
│       │   └── QuickViewModal.jsx
│       ├── context/
│       │   ├── AppContext.jsx
│       │   ├── AuthContext.jsx
│       │   ├── authContextValue.js
│       │   └── StorefrontContext.jsx
│       ├── data/
│       │   └── products.js
│       ├── hooks/
│       │   ├── useAuth.js
│       │   ├── useHealthCheck.js
│       │   └── useStorefront.js
│       ├── layouts/
│       │   ├── SellerLayout.jsx
│       │   └── StorefrontLayout.jsx
│       ├── pages/
│       │   ├── AccountPage.jsx
│       │   ├── CartPage.jsx
│       │   ├── CategoryPage.jsx
│       │   ├── HomePage.jsx
│       │   ├── LoginPage.jsx
│       │   ├── NotFoundPage.jsx
│       │   ├── ProductDetailPage.jsx
│       │   ├── RegisterPage.jsx
│       │   ├── SellerDashboardPage.jsx
│       │   ├── SellerLoginPage.jsx
│       │   ├── ShopPage.jsx
│       │   └── WishlistPage.jsx
│       ├── routes/
│       │   └── AppRoutes.jsx
│       ├── services/
│       │   ├── api.js
│       │   └── authService.js
│       ├── utils/
│       │   └── formatters.js
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── server/
    ├── .env.example
    ├── app.js
    ├── package.json
    ├── server.js
    ├── config/
    │   └── db.js
    ├── controllers/
    │   ├── authController.js
    │   └── healthController.js
    ├── middleware/
    │   ├── authMiddleware.js
    │   └── errorMiddleware.js
    ├── models/
    │   └── User.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── healthRoutes.js
    │   └── sellerRoutes.js
    └── utils/
        ├── jwt.js
        └── seedSeller.js
```

---

## 4. API Routes Implemented

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | API & MongoDB connection health check |
| `POST` | `/api/auth/register` | Public | Register new customer account (`role: "customer"`) & set HttpOnly JWT cookie |
| `POST` | `/api/auth/login` | Public | Authenticate customer or seller & set HttpOnly JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user profile |
| `GET` | `/api/seller/overview` | Seller Only | Verify seller-only role authorization |

---

## 5. Setup Instructions & Environment Variables

### `server/.env` (template in `server/.env.example`)
| Variable | Description | Example |
|---|---|---|
| `PORT` | Port for the Express server | `5000` |
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/stride?retryWrites=true&w=majority` |
| `JWT_SECRET` | Secret key for signing JWT tokens | `your_secure_random_secret` |
| `JWT_EXPIRES_IN` | JWT expiration window | `7d` |
| `CLIENT_URL` | Allowed frontend origin for CORS | `http://localhost:5173` |
| `SELLER_NAME` | Seeded seller display name | `STRIDE Seller Admin` |
| `SELLER_EMAIL` | Seeded seller email (for `npm run seed:seller`) | `seller@stride.pk` |
| `SELLER_PASSWORD` | Seeded seller password (min 6 chars) | `your_secure_seller_password` |

### `client/.env` (template in `client/.env.example`)
| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL for backend API requests | `http://localhost:5000/api` |

### Seeding the One-Time Seller Account
```bash
cd server
# Ensure MONGODB_URI, SELLER_EMAIL, and SELLER_PASSWORD are set in server/.env
npm run seed:seller
```

---

## 6. Completed Tasks

### Phase 1: Project Foundation
- [x] Structured `client/` and `server/` directories, Express server, Mongoose connector, `/api/health`, centralized error handling.

### Phase 2: Customer Storefront UI
- [x] Mock footwear dataset (14 products in PKR), `StorefrontContext`, editorial `Navbar`, `Footer`, `ProductCard`, `QuickViewModal`, `FilterSidebar`, `HomePage`, `ShopPage`, `CategoryPage`, `ProductDetailPage`, `WishlistPage`, and `CartPage`.

### Phase 3: Authentication & User Management
- [x] Created `User` Mongoose model (`server/models/User.js`) with `bcryptjs` password hashing, unique `email`, `role` (`customer` | `seller`), optional `phone`, and `timestamps`.
- [x] Implemented `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me` using HttpOnly JWT cookies (`server/utils/jwt.js`, `server/controllers/authController.js`).
- [x] Implemented `protect` and `authorizeRoles('seller')` middleware (`server/middleware/authMiddleware.js`) and protected `/api/seller/overview`.
- [x] Created one-time seller seed script (`server/utils/seedSeller.js`, `npm run seed:seller`) reading credentials strictly from `server/.env`.
- [x] Built `AuthContext`, `useAuth`, `authService.js`, `ProtectedRoute`, `LoginPage` (`/login`), `RegisterPage` (`/register`), `AccountPage` (`/account`), and `SellerLoginPage` (`/seller/login`).
- [x] Updated `Navbar` and `SellerLayout` with live auth state and logout functionality.

---

## 7. Pending Phases

- **Phase 4:** Footwear Catalog API & Seller Product Management (Product schema, CRUD APIs, replace mock data with live API, Seller product management UI)
- **Phase 5:** Cart, Checkout & Order Management (Persistent orders, stock updates, checkout flow, Seller order management)
- **Phase 6:** Seller Analytics & Polish (Recharts revenue/order analytics, UI refinement, end-to-end testing)

---

## 8. Known Issues / Configuration Pending

- **MongoDB Atlas Credentials Required:** `server/.env` does not exist yet with live `MONGODB_URI`, `JWT_SECRET`, and `SELLER_*` values. Live DB-backed registration, login, session persistence, and seller seeding must be tested once `server/.env` is configured.
- **Minor Lint Warnings:** `oxlint` reports 2 Fast Refresh warnings (`react(only-export-components)`) in `client/src/context/AppContext.jsx` and `client/src/context/StorefrontContext.jsx` (0 errors; production build succeeds cleanly).

---

## 9. Exact Next Recommended Task

1. Create `server/.env` from `server/.env.example`, add your `MONGODB_URI`, `JWT_SECRET`, `SELLER_EMAIL`, and `SELLER_PASSWORD`, and run `npm run seed:seller` inside `server/`.
2. Verify live registration, login, logout, session persistence, and seller route protection in the browser, then proceed to **Phase 4: Footwear Catalog API & Seller Product Management**.
