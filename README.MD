# UniRideSync — Student-Only Campus Ride Coordination

UniRideSync is a production-hardened PERN/React web application built exclusively for **verified university students** (`.edu` / `.edu.pk`), backed by **Supabase PostgreSQL**. Students can offer empty seats, search rides by campus corridor and time window, split fuel costs transparently, coordinate pickups in participant-only live chat, ask the bilingual AI Ride Assistant, and rate peers after completed trips.

---

## Live Deployments

- **Frontend (Vercel):** https://uniridesync.vercel.app
- **Backend API (Render):** https://uniridesync-api.onrender.com
- **API Health Check:** https://uniridesync-api.onrender.com/health

---

## Core Architecture & Features

- **University-Only Access Gate:** Enforces allowed academic email domains (`UNIVERSITY_EMAIL_DOMAIN`), 6-digit OTP verification with brute-force lockout, and real OTP-backed password reset.
- **Race-Safe Seat Booking (PostgreSQL):** Atomic SQL seat decrements (`WHERE status = 'open' AND available_seats > 0`) and conditional request claims prevent concurrent overbooking; riders can withdraw requests to reopen seats automatically.
- **Ride Lifecycle & Preferences:** Supports `costShare`, `ridePreference` (`any`, `women_only`, `men_only`), driver completion/cancellation cascades, and scheduled expiration sweeps.
- **Participant-Only Live Chat:** Cursor-polled pickup coordination threads (`?after=`) accessible only to the ride driver and accepted passengers.
- **Bilingual AI Ride Assistant:** Powered by Groq (`llama-3.3-70b-versatile`) with user-scoped conversation history and live `search_open_rides` tool calling across English, Urdu, and Roman Urdu.
- **Mutual Peer Ratings:** Post-trip ratings update driver/rider aggregate scores atomically and surface in user profiles and ride history.

---

## Local Development

### Backend (`server/`)
```bash
cd server
cp .env.example .env   # Configure DATABASE_URL (Supabase Session Pooler), JWT_SECRET, JWT_REFRESH_SECRET, UNIVERSITY_EMAIL_DOMAIN
npm install
npm run dev            # http://localhost:5000 (auto-creates PostgreSQL tables from src/db/schema.sql)
npm test               # Jest unit + pg-mem PostgreSQL integration tests
```

### Frontend (`client/`)
```bash
cd client
cp .env.example .env   # VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev            # http://localhost:5173
npm run lint
npm run build
```

---

## Deployment (Render + Vercel + Supabase)

### 1. Database on Supabase
- Create a Supabase project and copy the **Session Pooler** URI (IPv4-compatible for Render Free tier) from **Connect → Session Pooler**.
- On server boot, [schema.sql](server/src/db/schema.sql) automatically creates all tables and indexes idempotently.

### 2. Backend on Render (`render.yaml`)
- Connect the repository on Render using the root `render.yaml` Blueprint (`rootDir: server`, `healthCheckPath: /health`).
- Set secret environment variables in Render:
  - `DATABASE_URL` (Supabase Session Pooler URI)
  - `SUPABASE_URL`
  - `CLIENT_URL` (`https://uniridesync.vercel.app`)
  - `UNIVERSITY_EMAIL_DOMAIN` (e.g. `.edu,.edu.pk`)
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
  - `GROQ_API_KEY` (optional, enables AI Ride Assistant)

### 3. Frontend on Vercel (`client/vercel.json`)
- Import the repository in Vercel with **Root Directory** set to `client`.
- Build command: `npm run build` · Output directory: `dist` (`client/vercel.json` handles SPA routing).
- Set environment variable in Vercel:
  - `VITE_API_URL=https://uniridesync-api.onrender.com/api/v1`
  - `VITE_CURRENCY_LABEL=PKR` (optional)

---

## Team Synapse
- Muhammad Khan — Database & Integration Lead
- Talha Abid — Frontend Developer
- Hamza Ali — Backend Developer
- Zikra — Frontend Developer / Architecture
