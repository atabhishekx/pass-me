# Architecture — pass-me

> **Instant QR fest passes. Zero gate queues.**  
> **Lead Builder / Creator:** Abhishek Vishwakarma  
> **Default Demo Personas:** Abhishek Vishwakarma, Sanchita Warkad, Radha, Krishna

This document describes the system architecture, data model, concurrency guarantees, payment verification flow, and deployment topology of **pass-me** (Ascent Labs Flagship — Option B: PassEntry).

---

## 1. High-Level System Design

`pass-me` is structured as a **two-folder modular monolith**:

- **`client/`** — React + Vite + Tailwind CSS single-page app deployed on **Vercel**.
- **`server/`** — Node.js (ESM) + Express 5 + Mongoose 9 REST API deployed on **Render**.
- **MongoDB Atlas** — Primary database (`DATABASE_NAME=pass-me`).
- **Cloudinary** — Event banner image storage & optimization via in-memory streaming uploads.
- **Razorpay (Test Mode)** — Order creation & server-verified payments via HMAC-SHA256.

```mermaid
flowchart LR
    U["Student / Admin Browser"] --> V["Vercel (React + Vite SPA)"]
    V -->|"HTTPS + Bearer JWT"| R["Render (Express 5 API)"]
    R --> DB["MongoDB Atlas (pass-me)"]
    R --> CL["Cloudinary (Banner Images)"]
    R --> RP["Razorpay Test Mode (Orders / Verify)"]
    U -->|"Checkout Modal"| RP
```

---

## 2. Backend Layering (`server/src/`)

Strict separation of concerns keeps routes readable and business logic testable:

```text
server/src/
├── app.js                  # Express middleware, CORS, health check, route mounting, error handler
├── server.js               # Env validation, MongoDB connect, HTTP listen, graceful shutdown
├── config/
│   ├── env.js              # Centralized env loading & placeholder detection
│   ├── db.js               # Mongoose connection (supports explicit DATABASE_NAME)
│   ├── cloudinary.js       # Streaming upload_stream + asset cleanup
│   └── razorpay.js         # Lazy Razorpay SDK client
├── models/                 # Mongoose schemas, hooks, virtuals, indexes
├── services/               # Reusable domain logic (atomic seat allocation, TTL release)
├── controllers/            # Request orchestration & HTTP responses
├── routes/                 # URL mapping & middleware composition
├── middleware/             # auth (JWT), role (RBAC), upload (Multer), notFound, errorHandler
├── scripts/                # Development-only idempotent seed script
└── utils/                  # ApiError, asyncHandler, JWT, QR, HMAC signature, validators
```

---

## 3. Data Model

```mermaid
erDiagram
    USER ||--o{ EVENT : "creates"
    USER ||--o{ REGISTRATION : "books"
    EVENT ||--o{ REGISTRATION : "has"
    USER ||--o{ REGISTRATION : "checks_in"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "select:false, bcryptjs(12)"
        string role "student | admin"
        string institution
        string department
        string yearOfStudy
        string studentId
    }

    EVENT {
        ObjectId _id PK
        string title
        string description
        string category
        string bannerUrl
        date date
        string venue
        number ticketPrice "INR >= 0"
        number capacity "integer >= 1"
        number registeredCount "confirmed seats"
        number reservedCount "pending paid holds"
        string status "draft | published | cancelled | completed"
        ObjectId createdBy FK
    }

    REGISTRATION {
        ObjectId _id PK
        ObjectId event FK
        ObjectId user FK
        string ticketCode UK "PM-[0-9A-F]{8}"
        string qrDataUrl "PNG data URL"
        string registrationStatus "pending | confirmed | cancelled | expired"
        string paymentStatus "free | pending | paid | failed | refunded | expired"
        number amountPaid
        string razorpayOrderId UK
        string razorpayPaymentId UK
        date reservationExpiresAt
        boolean checkedIn
        date checkedInAt
        ObjectId checkedInBy FK
    }
```

### Key Indexes
- `User`: unique `email`, `role`.
- `Event`: `{ status, date }`, `{ category, status, date }`, `{ createdBy, createdAt }`, text index on `{ title, description, venue }`.
- `Registration`:
  - **Partial unique index** on `{ event: 1, user: 1 }` where `registrationStatus ∈ ['pending', 'confirmed']` — blocks duplicate active bookings while allowing retries after `failed` / `expired` attempts.
  - Sparse unique indexes on `ticketCode`, `razorpayOrderId`, and `razorpayPaymentId`.

---

## 4. Concurrency & Payment Integrity

### Overbooking Prevention (100 students, 10 seats left)
Every seat claim executes in **one atomic MongoDB operation**:

```js
Event.findOneAndUpdate(
  {
    _id: eventId,
    status: 'published',
    $expr: { $lt: [{ $add: ['$registeredCount', '$reservedCount'] }, '$capacity'] },
  },
  { $inc: { reservedCount: 1 } }, // or registeredCount for free events
  { new: true }
);
```

MongoDB evaluates the `$expr` guard and increments the counter atomically under a document write lock — it is impossible to exceed `capacity`.

### Paid Registration & Verification Flow

```mermaid
sequenceDiagram
    actor Student
    participant UI as Vercel Frontend
    participant API as Render Backend
    participant DB as MongoDB Atlas
    participant RZP as Razorpay Test Mode

    Student->>UI: Click "Buy pass"
    UI->>API: POST /api/payments/create-order
    API->>DB: Release expired holds + atomically increment reservedCount
    API->>RZP: Create Razorpay order (paise)
    API->>DB: Save pending Registration (15-min TTL)
    API-->>UI: { orderId, amount, keyId }
    UI->>RZP: Open Checkout Modal
    RZP-->>UI: { order_id, payment_id, signature }
    UI->>API: POST /api/payments/verify
    API->>API: HMAC-SHA256 timingSafeEqual verify
    API->>DB: Atomically confirm ticket + registeredCount +1, reservedCount -1
    API-->>UI: Confirmed pass (PM-XXXXXXXX + QR PNG)
```

### Single-Use Gate Check-In
`POST /api/admin/tickets/check-in` runs:

```js
Registration.findOneAndUpdate(
  { ticketCode, registrationStatus: 'confirmed', checkedIn: false },
  { $set: { checkedIn: true, checkedInAt: new Date(), checkedInBy: adminId } },
  { new: true }
);
```

If two volunteers scan the exact same QR code at the exact same millisecond, only **one** request flips `checkedIn` to `true`. The second receives `409 Conflict`.

---

## 5. Frontend Architecture (`client/src/`)

- **Code-Splitting:** `MyTicketsPage` and `AdminDashboardPage` (which bundles `html5-qrcode`) are lazy-loaded via `React.lazy` + `Suspense`, keeping the landing bundle light (~384 kB raw / ~122 kB gzip).
- **Design System:** Swiss ticket-stub aesthetic (`#F7F8FA` canvas, `#0F172A` slate ink, `#0D9488` signal teal), paired with `Space Grotesk`, `Inter`, and `JetBrains Mono`. Respects `prefers-reduced-motion`.
- **Auth State:** `AuthContext` hydrates from `/api/auth/me` on mount and auto-clears sessions on `401` responses.

---

## 6. Security Controls

- Public signup strictly forces `role: 'student'` (prevents privilege escalation).
- Passwords hashed with `bcryptjs` (12 salt rounds), excluded by both `select: false` and `toJSON`.
- Regex special characters escaped in search queries (`escapeRegex`).
- CORS restricted to `CLIENT_URL` origins; unauthorized origins return `403`.
- Error stack traces hidden automatically when `NODE_ENV=production`.
- Razorpay signatures verified via `crypto.timingSafeEqual`.
