# STRIDE – Move Beyond Limits

A full-stack MERN e-commerce SaaS-style platform for a premium single-brand footwear store, featuring a dedicated **Customer Storefront** and a logically separated **Seller Dashboard**.

---

## 1. Project Overview

**STRIDE – Move Beyond Limits** is built with a monochrome editorial aesthetic (black, off-white, and neutral grey) and real MongoDB Atlas persistence via Mongoose. It separates customer shopping journeys from seller store operations with role-based JWT authentication stored in HttpOnly cookies.

---

## 2. Main Features

- **Customer Storefront:** Editorial homepage, filterable catalog (`/shop`), gender & drop collections (`/men`, `/women`, `/new-arrivals`), product detail view with UK size availability, Quick View modal, live search overlay, persistent wishlist, persistent shopping bag, Cash on Delivery (COD) checkout, and real-time order tracking with eligible order cancellation.
- **Seller Dashboard:** Dedicated `/seller` console with live database metrics, full product CRUD with size-wise inventory, category taxonomy management, stock control with low-stock alerts, order fulfillment workflow (`Pending → Confirmed → Processing → Shipped → Delivered / Returned`, or `Cancelled` before shipping) with once-only stock restoration, and customer directory.

---

## 3. Technology Stack

### Frontend (`client/`)
- React 19 + Vite 8
- JavaScript (ES Modules)
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router DOM v7
- Axios (`withCredentials: true`)
- Context API (`AuthContext`, `StorefrontContext`, `AppContext`)
- Lucide React

### Backend (`server/`)
- Node.js (ES Modules) & Express.js
- MongoDB Atlas & Mongoose
- `bcryptjs` (password hashing)
- `jsonwebtoken` + `cookie-parser` (HttpOnly JWT cookies)
- `dotenv` & `cors`

---

## 4. Customer Functionality

- Browse active footwear by category, UK size, color, price range (PKR), and sort order.
- Register (`/register`) and sign in (`/login`) with persistent HttpOnly cookie sessions.
- Save products to a DB-backed wishlist (`/wishlist`) and move items to bag with UK size selection.
- Manage bag quantities (`/cart`) with live server-side stock validation.
- Place Cash on Delivery (COD) orders (`/checkout`) with server-calculated pricing and automatic stock deduction.
- Track orders (`/orders`, `/orders/:id`) via status timeline and cancel eligible (`pending` / `confirmed`) orders.

---

## 5. Seller Dashboard Functionality

- Protected seller sign-in (`/seller/login`) with role verification (`role: "seller"`).
- Store overview (`/seller`) showing real order counts, non-cancelled revenue, active/draft products, low-stock alerts, and recent orders.
- Product management (`/seller/products`, `/seller/products/new`, `/seller/products/:id/edit`).
- Category management (`/seller/categories`) with duplicate prevention and safe deletion.
- Size-wise inventory editor (`/seller/inventory`) with configurable low-stock threshold.
- Order management (`/seller/orders`, `/seller/orders/:id`) with validated status transitions and atomic once-only stock restoration on cancellation.
- Customer directory (`/seller/customers`) showing order counts and non-cancelled spending.
- Analytics (`/seller/analytics`) with revenue over time, period comparison, top products, category sales, and order status. Days are counted in Pakistan time.
- Store settings (`/seller/settings`) for the shipping fee, free shipping threshold, low-stock threshold, and support contact details.

---

## 6. Project Folder Structure

```text
STRIDE-Move Beyond Limit/
├── .gitignore
├── PROJECT_PROGRESS.md
├── README.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       ├── context/
│       ├── data/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       │   └── seller/
│       ├── routes/
│       ├── services/
│       ├── utils/
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── server/
    ├── .env.example
    ├── app.js
    ├── package.json
    ├── server.js
    ├── config/
    ├── controllers/
    ├── middleware/
    ├── models/
    ├── routes/
    └── utils/
```

---

## 7. Installation Instructions

### Prerequisites
- Node.js v18+ (tested on v24.20.0)
- npm v9+ (tested on v11.19.0)
- MongoDB Atlas account (or local MongoDB instance)

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

---

## 8. Environment Variable Setup

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/stride?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Seller sign-in, applied when the server starts
SELLER_NAME=STRIDE Seller Admin
SELLER_EMAIL=seller@stride.pk
SELLER_PASSWORD=replace_with_strong_password

# Order status emails. Leave the key empty to keep them off.
BREVO_API_KEY=
EMAIL_FROM=info@sanestix.com
```

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 9. MongoDB Atlas Configuration

1. Create a cluster in **MongoDB Atlas**.
2. Create a database user with read/write permissions.
3. Whitelist your IP address (`0.0.0.0/0` for development if needed) under **Network Access**.
4. Copy the connection string into `MONGODB_URI` in `server/.env`.

---

## 10. Seller Account Setup

Public seller registration is intentionally disabled. The server sets up the seller account from `SELLER_EMAIL` and `SELLER_PASSWORD` each time it starts:

- If no account has that email, it creates the seller.
- If you change `SELLER_PASSWORD`, the new password works after the next restart, and every device signed in with the old one is signed out. Restarting without changing it leaves the account alone.
- If a customer account already uses that email, nothing changes. Use a different email.
- If you change `SELLER_EMAIL`, the new email becomes the seller and the old one turns into an ordinary customer account. Changing it back gives the old one seller access again.

Enter the values without quotes. The password needs at least 6 characters, and spaces at either end are ignored. The server log has a `[Seller]` line that says what happened, without the email or password.

To do the same without starting the server:

```bash
cd server
npm run seed:seller
```

---

## 11. Frontend and Backend Startup Commands

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — Frontend Client (http://localhost:5173)
cd client
npm run dev
```

---

## 12. API Overview

| Group | Endpoints | Access |
|---|---|---|
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Public / Protected |
| **Products** | `GET /api/products`, `GET /api/products/:id`, `GET /api/categories` | Public |
| **Seller Catalog** | `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`, `GET /api/seller/products`, `PATCH /api/seller/inventory/:id`, `/api/seller/categories` | Seller |
| **Seller Ops** | `GET /api/seller/dashboard`, `GET /api/seller/orders`, `GET /api/seller/orders/:id`, `PATCH /api/seller/orders/:id/status`, `GET /api/seller/customers`, `GET /api/seller/analytics?range=7d\|30d\|12w\|12m`, `GET /api/seller/settings`, `PUT /api/seller/settings` | Seller |
| **Store** | `GET /api/settings`, `POST /api/newsletter` | Public |
| **Sharing** | `GET /api/share/product/:id` (link preview), `GET /api/share/sitemap.xml` | Public |
| **Cart & Wishlist** | `/api/cart/*`, `/api/wishlist/*` | Customer |
| **Orders** | `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel` | Customer |

---

## 13. Testing Instructions

### Order flow tests (`server/`)
```bash
cd server
npm test
```
Runs sign-up, sign-in, COD checkout, stock, seller status updates and cancellation against a temporary local MongoDB (Node.js v20.19+). The first run downloads MongoDB, so it takes longer. The tests never read `server/.env` or connect to your real database.

```bash
# Frontend lint & production build
cd client
npm run lint
npm run build
```

With `server/.env` configured and both servers running:
1. Verify `GET http://localhost:5000/api/health` shows `database.status: "connected"`.
2. Sign in at `/seller/login`, create categories & active products, and verify they appear on `/shop` and `/`.
3. Register a customer at `/register`, add items to bag/wishlist, place a COD order at `/checkout`, verify stock deduction, and test status updates & cancellation stock restoration from `/seller/orders`.

---

## 14. Deployment Preparation

- Set `NODE_ENV=production` on the backend host so `errorMiddleware.js` hides stack traces and internal 500 error details, and sign-in cookies are only sent over HTTPS.
- Sign-in cookies use `SameSite=Lax`, so the shop and API must share one address through the `/api` forwarding below. Calling the Render address directly from the shop will not keep anyone signed in.
- Set `JWT_SECRET`. The server does not start without it.
- Set `CLIENT_URL` to your deployed frontend origin.
  `CLIENT_URL` must match the browser's address exactly: include `https://` and no path.
- On Vercel, set the project's Root Directory to `client/`. `client/vercel.json` lists every page address, such as `/shop`, and serves `index.html` for it. Any other address gets the "Page not found" page. When you add a page to `AppRoutes.jsx`, add its address there too, or refreshing that page will not work.
- Product links opened by WhatsApp, Facebook and similar apps go to `/api/share/product/:id`, which gives them the photo, name and price for the link preview.
- The live shop is `https://stridepk.vercel.app` and its API runs on Render at `https://stride-api-ys8m.onrender.com/api`. Change settings on that existing Render service; don't create a second one.
- `client/vercel.json` forwards `/api` on the shop's address to that Render API, so sign-in cookies belong to the shop's own address and Safari keeps them. For this to take effect, set `VITE_API_BASE_URL=/api` in Vercel and redeploy. If the Render address changes, update `client/vercel.json` too.
- Order status emails go to the email given at checkout when an order is placed and at every status change. To turn them on:
  1. Create a free account at [brevo.com](https://www.brevo.com) (300 emails a day).
  2. In Brevo, add and authenticate `sanestix.com` by adding the DNS records it shows. Without this, Brevo replaces the sender address with one of its own.
  3. Create an API key in Brevo, then set it as `BREVO_API_KEY` on Render. Emails come from `info@sanestix.com`; set `EMAIL_FROM` to use another address on an authenticated domain.
  4. In Brevo, open Settings > Security > Authorized IPs and keep blocking off for API keys. Render's outgoing addresses are shared and can change, and Brevo can switch blocking on by itself after 30 days.
  The server log has an `[Email]` line that says whether emails are on, and one for each email that could not be sent. The link in the email uses `CLIENT_URL`.
- Build the frontend with `npm run build` in `client/` (`dist/`).
