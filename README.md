# pass-me

> **Instant QR fest passes. Zero gate queues.**

![React](https://img.shields.io/badge/React-19-0D9488?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-0F172A?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0D9488?style=flat-square&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-0F172A?style=flat-square&logo=nodedotjs&logoColor=white)
![MongoDB Atlas](https://img.shields.io/badge/MongoDB_Atlas-pass--me-059669?style=flat-square&logo=mongodb&logoColor=white)
![Razorpay](https://img.shields.io/badge/Razorpay-Test_Mode-0284C7?style=flat-square)

A full-stack fest ticketing and QR-based entry verification platform built by **Abhishek Vishwakarma** under the **Ascent Labs Flagship** brief (**Option B — PassEntry**), grounded in the college-fest ecosystem of **Thakur College of Engineering & Technology (TCET), Mumbai** (with configurable institutional branding — not hardcoded to any single college).

- **GitHub:** https://github.com/atabhishekx/pass-me
- **Creator:** **Abhishek Vishwakarma** — [LinkedIn](https://www.linkedin.com/in/atabhishekx/) · [GitHub](https://github.com/atabhishekx/pass-me)
- **API Health:** https://pass-me-7g7s.onrender.com/api/health
- **Default Demo Team / Personas:** Abhishek Vishwakarma, Sanchita Warkad, Radha, Krishna

## Documentation

| Document | Contents |
| :--- | :--- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design, Mermaid ER & payment sequence diagrams, concurrency & security model |
| [AGENT.md](AGENT.md) | Conventions, commands, invariants, and file map for contributors & AI agents |
| [API.md](API.md) | Complete REST API endpoint reference with examples |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Production runbook for Atlas, Cloudinary, Razorpay, Brevo, Render & Vercel |

## Key Features

- **Instant `PM-` QR Passes:** Cryptographic `PM-<8 uppercase hex>` pass codes with downloadable PNG QR codes and fullscreen gate view.
- **Zero Overbooking:** Atomic MongoDB `$expr` + `$inc` updates separate `registeredCount` and 15-minute `reservedCount` holds.
- **Razorpay Test Mode Payments:** Backend order creation, HMAC-SHA256 verification (`crypto.timingSafeEqual`), and idempotent confirmation.
- **72-Hour Cancel Enrollment:** Self-service cancellation (≥72h before event start) that automatically returns seats to the pool.
- **HTML QR Confirmation Emails:** Brevo HTTPS API (for Render Free Tier) with automatic Gmail SMTP (CID inline QR) fallback + one-click resend.
- **Enrollment Celebration Popup:** Personalized confetti confirmation modal with live QR code, pass code, and email confirmation badge.
- **Admin Operations Console:** Live MongoDB-aggregated KPIs, Event CRUD with Cloudinary banner uploads, Registration search/filters, `CheckInLog` audit trail, and camera-based QR Gate Scanner (`html5-qrcode`) with atomic single-use check-in.
- **Mobile-First UX & SEO:** Sticky mobile CTA bar, full-width tap targets, custom SVG logo/favicon, Open Graph, Twitter Card, `robots.txt`, `sitemap.xml`, and JSON-LD schema.

## Demo Video

▶️ **[Watch the pass-me Full HD Demo Video](docs/pass-me-linkedin-demo.mp4)** *(~2m 28s · Animated Problem → Fast Gate intro, live app walkthrough, QR pass, Admin Console & Gate Scanner)*

## Screenshots

| | |
| :---: | :---: |
| ![pass-me Screenshot 1](docs/screenshots/Submission/submission%20(1).jpeg) | ![pass-me Screenshot 2](docs/screenshots/Submission/submission%20(2).jpeg) |
| ![pass-me Screenshot 3](docs/screenshots/Submission/submission%20(3).jpeg) | ![pass-me Screenshot 4](docs/screenshots/Submission/submission%20(4).jpeg) |

*More views available in [`docs/screenshots/Submission/`](docs/screenshots/Submission/).*

## Roadmap — Phase 6 (Planned AI Features)

- AI-powered event recommendations based on student branch & past registrations
- Natural-language event search & Q&A assistant
- Smart organizer analytics & attendance forecasting

---

## Project Status

- **Phase 1 — Backend Core:** Complete
- **Phase 2 — Payments, QR & Admin APIs:** Complete
- **Phase 3 — Frontend Core (React + Vite + Tailwind):** Complete
- **Phase 4 — Complete Application UI:** Complete
- **Phase 5 — Polish & Deployment:** Complete

---

## Architecture

`pass-me` uses a clean **two-folder modular monolith** (`server/` and `client/` — `client/` will be scaffolded in Phase 3).

```text
pass-me/
├── .gitignore
├── README.md
└── server/
    ├── .env.example
    ├── package.json
    └── src/
        ├── app.js              # Express app setup (CORS, parsers, routes, error handling)
        ├── server.js           # Entry point (env check, MongoDB connect, graceful shutdown)
        ├── config/
        │   ├── env.js          # Centralized environment config
        │   ├── db.js           # MongoDB / Mongoose connection
        │   ├── cloudinary.js   # Cloudinary client + streaming buffer upload
        │   └── razorpay.js     # Lazy Razorpay client (wired in Phase 2)
        ├── models/
        │   ├── User.js         # Auth, roles (student/admin), bcryptjs hashing
        │   ├── Event.js        # Event metadata, pricing, capacity, seat counters
        │   └── Registration.js # Concurrency-safe schema for Phase 2 tickets & payments
        ├── middleware/
        │   ├── auth.js         # JWT verification (`protect`)
        │   ├── role.js         # Role-based access control (`authorizeRoles`)
        │   ├── upload.js       # Multer memory upload (JPEG/PNG/WebP, max 5 MB)
        │   ├── notFound.js     # 404 handler
        │   └── errorHandler.js # Centralized error translator
        ├── controllers/
        │   ├── authController.js
        │   └── eventController.js
        ├── routes/
        │   ├── authRoutes.js
        │   └── eventRoutes.js
        └── utils/
            ├── ApiError.js
            ├── asyncHandler.js
            ├── generateToken.js
            ├── ticketCode.js   # PM-<8 uppercase hex> ticket code generator
            └── validators.js   # Request validation & regex escaping
```

---

## Tech Stack (Phase 1)

- **Runtime:** Node.js (ESM, `>=20`)
- **Framework:** Express.js
- **Database:** MongoDB & Mongoose
- **Auth & Security:** `bcryptjs`, `jsonwebtoken`, `cors`
- **File Uploads:** `multer` (memory storage) + `cloudinary`
- **Payments & QR (configured, wired in Phase 2):** `razorpay`, `qrcode`
- **Config:** `dotenv`

---

## Setup & Installation

### 1. Install dependencies

```bash
cd server
npm install
```

### 2. Configure environment variables

Copy the example environment file and fill in your real credentials (never commit `.env`):

```bash
cp .env.example .env
```

Required for Phase 1 startup:
- `MONGODB_URI` — MongoDB Atlas URI or local MongoDB URI
- `JWT_SECRET` — Random secret string (minimum 32 characters recommended for production)

Optional in Phase 1 (required for banner uploads & Phase 2 payments):
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`

### 3. Run the server

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

The API runs on `http://localhost:5000` by default.

---

## Phase 1 API Endpoints

### Health Check

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns app metadata, DB connection state, and integration status |

### Authentication

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new student account (`role` is always forced to `student`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive a JWT |
| `GET` | `/api/auth/me` | Private | Fetch the authenticated user's profile |

**Register example:**

```json
POST /api/auth/register
{
  "name": "Abhishek Vishwakarma",
  "email": "abhishek@example.com",
  "password": "Password@123",
  "department": "AI & ML",
  "yearOfStudy": "TE"
}
```

### Events

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | List events with `q`, `category`, `priceType`, `status`, `upcoming`, `sort`, `page`, `limit` |
| `GET` | `/api/events/:id` | Public | Fetch single event details |
| `POST` | `/api/events` | Admin | Create an event (JSON or `multipart/form-data` with `banner` image) |
| `PUT` | `/api/events/:id` | Admin | Update an event (blocks reducing `capacity` below allocated seats) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event (blocks deletion if confirmed registrations exist) |

**Allowed categories:** `technical`, `cultural`, `workshop`, `sports`, `department`, `club`, `guest-lecture`, `other`

**Ticket code format (Phase 2):** `PM-<8 uppercase hex>` (e.g., `PM-3A9F0C12`)

### 4. Run the frontend (Phase 3)

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

The React + Vite app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

---

## Phase 2 API Endpoints

### Registrations & Payments (Protected)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/registrations/free` | Auth | Atomically claim a seat on a free event and issue a `PM-` QR ticket |
| `POST` | `/api/payments/create-order` | Auth | Reserve a seat (15-min TTL) and create a Razorpay Test Mode order |
| `POST` | `/api/payments/verify` | Auth | Verify HMAC-SHA256 Razorpay signature and issue QR ticket (idempotent) |
| `POST` | `/api/payments/fail` | Auth | Mark a pending payment as failed and release the reserved seat |

### Tickets (Protected)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tickets/my` | Auth | List the authenticated user's registrations and QR codes |
| `GET` | `/api/tickets/:ticketCode` | Owner / Admin | Fetch a single ticket by `PM-XXXXXXXX` code |

### Admin Operations (`admin` role required)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/stats` | Admin | Live MongoDB-aggregated KPIs, event breakdown, and category breakdown |
| `GET` | `/api/admin/registrations` | Admin | Filterable/searchable registration list with pagination |
| `GET` | `/api/admin/tickets/verify/:ticketCode` | Admin | Verify ticket validity by manual code |
| `POST` | `/api/admin/tickets/verify` | Admin | Verify ticket from scanned QR JSON payload or manual code |
| `POST` | `/api/admin/tickets/check-in` | Admin | Atomic single-use check-in (blocks duplicate QR scans with `409`) |
| `POST` | `/api/admin/reservations/release-expired` | Admin | Manually release expired unpaid seat holds |

## Development-Only Demo Accounts & Seeding

Run the idempotent development seed script after setting `MONGODB_URI` in `server/.env`:

```bash
cd server
npm run seed
```

- **Admin:** `admin@passme.test` / `Admin@123`
- **Student:** `student@passme.test` / `Student@123`

The seed script refuses to run when `NODE_ENV=production`. Never use demo credentials in production.

---

## Deployment

### Backend — Render (`render.yaml`)

1. Connect the `AscentLabs_Flagship` repository on Render and use the included [render.yaml](render.yaml) blueprint (root directory: `server`).
2. Supply environment variables (`MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `CLOUDINARY_*`, `RAZORPAY_*`).
3. Render monitors `/api/health` automatically.

### Frontend — Vercel (`client/vercel.json`)

1. Import the repository on Vercel with **Root Directory** set to `client`.
2. Build command: `npm run build` | Output directory: `dist`.
3. Set `VITE_API_URL` to your deployed Render API URL (e.g., `https://pass-me-api.onrender.com/api`).
4. [client/vercel.json](client/vercel.json) handles SPA fallback rewrites for client-side routes (`/events/:id`, `/my-tickets`, `/admin`).

---

## Key Security & Concurrency Guarantees

- **Zero overbooking:** Atomic `$expr` + `$inc` updates on `Event.registeredCount` and `Event.reservedCount`.
- **Expired hold recovery:** Unpaid 15-minute Razorpay seat reservations release atomically.
- **Tamper-proof payments:** HMAC-SHA256 verification with `crypto.timingSafeEqual` on the backend; idempotent ticket confirmation.
- **Single-use QR check-in:** Atomic `findOneAndUpdate({ checkedIn: false })` blocks duplicate scans with `409 Conflict`.
- **Strict RBAC:** Public signup always forces `role: 'student'`; `/api/admin/*` requires valid JWT + `admin` role.
