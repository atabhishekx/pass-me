# API Reference — pass-me

Base URL (local): `http://localhost:5000/api`  
Base URL (production): `https://<your-render-service>.onrender.com/api`

All protected routes require:

```http
Authorization: Bearer <jwt_token>
```

Standard error response format:

```json
{
  "success": false,
  "message": "Human-readable error message",
  "errors": { "field": "Optional validation message" }
}
```

---

## Health

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | App metadata, DB connection state, Cloudinary/Razorpay config status |

---

## Authentication

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new student (`role` is always forced to `student`) |
| `POST` | `/auth/login` | Public | Authenticate and return `{ token, user }` |
| `GET` | `/auth/me` | Bearer | Return the currently authenticated user |

### `POST /auth/register` example

```json
{
  "name": "Abhishek Vishwakarma",
  "email": "abhishek@example.com",
  "password": "Password@123",
  "department": "AI & ML",
  "yearOfStudy": "TE",
  "studentId": "PM-2026-001"
}
```

---

## Events

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/events` | Public | Query: `q`, `category`, `priceType` (`free`/`paid`), `status`, `upcoming`, `sort`, `page`, `limit` |
| `GET` | `/events/:id` | Public | Fetch single event details |
| `POST` | `/events` | Admin | Create event (JSON or `multipart/form-data` with `banner` image) |
| `PUT` | `/events/:id` | Admin | Update event (prevents shrinking capacity below allocated seats) |
| `DELETE` | `/events/:id` | Admin | Delete event (blocked with `409` if confirmed registrations exist) |

**Categories:** `technical`, `cultural`, `workshop`, `sports`, `department`, `club`, `guest-lecture`, `other`

---

## Registrations & Payments

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/registrations/free` | Bearer | Atomically claim 1 seat on a free event and issue `PM-` QR ticket |
| `POST` | `/payments/create-order` | Bearer | Reserve 1 seat (15-min TTL) and create Razorpay order |
| `POST` | `/payments/verify` | Bearer | Verify HMAC-SHA256 Razorpay signature and issue ticket (idempotent) |
| `POST` | `/payments/fail` | Bearer | Mark pending order failed and release reserved seat |

---

## Tickets

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/tickets/my` | Bearer | List authenticated user's tickets & QR codes |
| `GET` | `/tickets/:ticketCode` | Owner / Admin | Fetch a single ticket by `PM-XXXXXXXX` code |
| `POST` | `/tickets/:ticketCode/email` | Owner / Admin | Send or resend the HTML QR pass email (Brevo HTTPS / Gmail SMTP) |
| `POST` | `/tickets/:ticketCode/cancel` | Owner / Admin | Cancel enrollment (≥72h before event start) & release seat atomically |

---

## Admin Operations (`role: 'admin'`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/admin/stats` | Admin | Real MongoDB aggregations (revenue, passes, check-ins, category breakdown) |
| `GET` | `/admin/registrations` | Admin | Filter by `eventId`, `registrationStatus`, `paymentStatus`, `checkedIn`, `q` |
| `GET` | `/admin/tickets/verify/:ticketCode` | Admin | Verify pass validity by manual code |
| `POST` | `/admin/tickets/verify` | Admin | Verify pass from scanned QR JSON payload or manual code |
| `POST` | `/admin/tickets/check-in` | Admin | Atomic single-use check-in (`409` on duplicate scan) |
| `POST` | `/admin/reservations/release-expired` | Admin | Manually release expired unpaid seat holds |
