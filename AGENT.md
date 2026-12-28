# AGENT.md — Engineering Guide for Contributors & AI Agents

This file defines the repository layout, conventions, commands, and non-negotiable invariants for working on **pass-me** (created and maintained by **Abhishek Vishwakarma**).

---

## 1. Repository Identity

- **Product:** `pass-me`
- **Tagline:** `"Instant QR fest passes. Zero gate queues."`
- **Lead Builder / Creator:** Abhishek Vishwakarma
- **Default Sample/Demo Names:** Abhishek Vishwakarma, Sanchita Warkad, Radha, Krishna
- **Ticket Code Format:** `PM-<8 uppercase hex>` (regex: `/^PM-[0-9A-F]{8}$/`). **Never** use `PE-`.
- **Repository:** `https://github.com/atabhishekx/pass-me`

---

## 2. Commands

```powershell
# Backend (port 5000)
npm --prefix server install
npm --prefix server run dev      # nodemon
npm --prefix server run start    # production
npm --prefix server run seed     # dev-only demo seed (blocked in production)

# Frontend (port 5173)
npm --prefix client install
npm --prefix client run dev      # Vite dev server
npm --prefix client run build    # production build to client/dist
npm --prefix client run preview  # preview built bundle
```

---

## 3. Non-Negotiable Invariants

1. **No fake implementations:** Never stub out payments, fabricate analytics, or fake QR verification.
2. **Keep business logic out of routes:** Routes wire middleware to controllers; reusable domain/concurrency logic lives in `server/src/services/`.
3. **Never trust client roles or payments:**
   - Public `POST /api/auth/register` must always set `role: 'student'`.
   - Paid tickets must only be confirmed after backend HMAC-SHA256 verification using `crypto.timingSafeEqual`.
4. **Always use atomic MongoDB updates for seats and check-ins:**
   - Never do read-then-write (`if (event.registeredCount < event.capacity) { event.registeredCount++; await event.save(); }`).
   - Always use `findOneAndUpdate` with `$expr` (seats) or `checkedIn: false` (gate scan).
5. **Secrets hygiene:** Never commit `.env` files. Keep `.env.example` synced whenever adding env vars.
6. **Respect `DATABASE_NAME`:** Always keep `dbName: env.databaseName` in `mongoose.connect()` so Atlas URIs without a path don't fall back to `test`.
7. **Hide stack traces in production:** Keep `NODE_ENV=production` on Render and guard `stack` inside `errorHandler.js`.
8. **Code-split heavy frontend routes:** Keep `AdminDashboardPage` (`html5-qrcode`) lazy-loaded via `React.lazy`.

---

## 4. Key File Map

| Area | File(s) |
| :--- | :--- |
| Express app & CORS | `server/src/app.js` |
| Env & placeholder check | `server/src/config/env.js` |
| MongoDB connection | `server/src/config/db.js` |
| Cloudinary & Razorpay | `server/src/config/cloudinary.js`, `razorpay.js` |
| Schemas | `server/src/models/User.js`, `Event.js`, `Registration.js` |
| Concurrency service | `server/src/services/registrationService.js` |
| Controllers | `server/src/controllers/*Controller.js` |
| Dev seed | `server/src/scripts/seed.js` |
| Frontend router | `client/src/App.jsx` |
| Axios client | `client/src/api/client.js` |
| Auth state | `client/src/context/AuthContext.jsx` |
| Design tokens & motion | `client/src/index.css` |
| Deployment configs | `render.yaml`, `client/vercel.json` |

---

## 5. Before Pushing Changes

1. Confirm `git status` shows no `.env`, `node_modules/`, or temp artifacts.
2. Run `npm --prefix client run build` (must exit `0` with no errors).
3. Run `node --check server/src/server.js` and `node --check server/src/app.js` (or any modified backend file).
4. Verify `/api/health` and the touched UI flows if changing routes, auth, or env vars.
