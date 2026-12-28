# Deployment Runbook — pass-me

Production stack: **MongoDB Atlas** + **Cloudinary** + **Razorpay Test Mode** + **Render (API)** + **Vercel (Frontend)**.

---

## 1. MongoDB Atlas

1. Create an **M0 free cluster**.
2. **Database Access:** Create a database user with read/write privileges.
3. **Network Access:** Add `0.0.0.0/0` so Render's outbound IPs can connect.
4. **Connect → Drivers:** Copy your URI into `MONGODB_URI`.
5. Set `DATABASE_NAME=pass-me` (explicitly respected by `server/src/config/db.js`).

---

## 2. Render (Backend API)

Deploy via Blueprint ([render.yaml](render.yaml)) or Web Service:

- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`

Required environment variables:

| Key | Value |
| :--- | :--- |
| `NODE_ENV` | `production` (hides stack traces) |
| `MONGODB_URI` | Atlas connection string |
| `DATABASE_NAME` | `pass-me` |
| `JWT_SECRET` | 64-byte random hex string |
| `JWT_EXPIRES_IN` | `7d` |
| `CLIENT_URL` | Exact **stable Vercel production domain** (no trailing slash) |
| `CLOUDINARY_CLOUD_NAME` | From Cloudinary Dashboard |
| `CLOUDINARY_API_KEY` | From Cloudinary Dashboard |
| `CLOUDINARY_API_SECRET` | From Cloudinary Dashboard |
| `RAZORPAY_KEY_ID` | `rzp_test_...` |
| `RAZORPAY_KEY_SECRET` | Razorpay Test Mode secret |
| `BREVO_API_KEY` | Brevo v3 API key (recommended for Render Free Tier over HTTPS) |
| `BREVO_SENDER_EMAIL` | Verified sender email in Brevo |
| `EMAIL_USER` / `EMAIL_PASS` | Optional Gmail SMTP fallback for local dev (16-char App Password) |

Verify live health: `https://<your-render-url>.onrender.com/api/health` → confirm `database: "connected"`, `cloudinary: "configured"`, `razorpay: "configured"`.

---

## 3. Vercel (Frontend)

- **Root Directory:** `client`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- SPA deep-link rewrites are handled by [client/vercel.json](client/vercel.json).

Environment variables:

| Key | Value |
| :--- | :--- |
| `VITE_API_URL` | `https://<your-render-url>.onrender.com/api` (must end with `/api`) |
| `VITE_APP_NAME` | `pass-me` |
| `VITE_INSTITUTION_NAME` | Configurable college/organization name |

> **Important:** Vite embeds `VITE_*` variables at **build time**. Always trigger **Redeploy** after editing them.

---

## 4. Common Troubleshooting

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| Render exit status 1: `IP isn't whitelisted` | Atlas blocks Render IPs | Add `0.0.0.0/0` in Atlas → Network Access |
| Axios `Network Error` on Vercel | CORS mismatch or missing `/api` | Use the **stable Vercel production domain** in Render's `CLIENT_URL` (no trailing slash), verify `VITE_API_URL` ends in `/api`, then redeploy |
| Response shows `"stack"` field | `NODE_ENV` is not `production` | Set `NODE_ENV=production` on Render |
| Opening Render `/` shows 404 | Routes live under `/api/*` | Check `/api/health` |
| Data lands in `test` DB | Missing `DATABASE_NAME` | Set `DATABASE_NAME=pass-me` on Render |
| Email times out on Render | Render Free Tier blocks SMTP ports 25/465/587 | Use `BREVO_API_KEY` + `BREVO_SENDER_EMAIL` (HTTPS port 443) |
| Brevo returns `401 unauthorized` | Authorized IP blocking enabled | Disable IP restriction in Brevo → Security → Authorised IPs |
