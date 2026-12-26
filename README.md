# Campus Resource Booking Service: Next.js frontend

CSC337 Advanced Web Technologies, Lab Final Term Exam. **Abdullah Abid, FA23-BCS-006.**

- **Live (Vercel):** https://csc337-lab-final-fa23-bcs-006.vercel.app
- **Health check:** https://csc337-lab-final-fa23-bcs-006.vercel.app/api/health
- **Live API (my Lab Mid backend):** https://csc337-api-fa23-bcs-006.vercel.app/api/v1/resources
- **Repository:** https://github.com/Abdullah-Abid1/csc337-lab-final-fa23-bcs-006

Variant **2** (last digit 6, and 6 mod 4 = 2): Resource A = **Study room**, Booking B = **Booking**, the rule that returns **409** = *time slot overlaps*.

Stack: Next.js 15 (App Router), TypeScript, Tailwind CSS v4, TanStack Query v5, NextAuth v4 (Credentials), pino, Jest + React Testing Library, Playwright.

## Pages

| Route | What it is | Rendering |
|---|---|---|
| `/` | Landing page with a description and links | SSG |
| `/resources` | Study rooms, with search (`?q=`) and pagination (`?page=`) | SSR (no cache) |
| `/resources/[id]` | Room detail page. An unknown id shows a custom 404 | ISR (revalidate 60 s) |
| `/dashboard` | The student's bookings and a booking form | Client Component (TanStack Query) |
| `/staff` | All bookings, with forward-only status changes | SSR + server-side role check |
| `/login` | Credentials login | static shell + client form |

`DECISIONS.md` gives the reason for each choice.

## API: `backend/` (my Lab Mid API, updated for the Final)

The backend is my **CSC337 Lab Mid** Express API (Variant 2: Study Room), moved into `backend/` and updated
to the Lab Final contract. The original midterm design is in `backend/DESIGN-midterm.md`.
The frontend only talks to it through **`API_BASE_URL`**, which is an environment variable and is never committed.

- **Live API:** https://csc337-api-fa23-bcs-006.vercel.app/api/v1 (a separate Vercel project)
- **Kept from the midterm:** JWT + RBAC (`authenticate` / `authorize`), the overlap rule (409), the state machine (pending → confirmed → completed, or cancelled; anything else is 422), the cache-aside room cache (`X-Cache`), and the Socket.IO event catalogue (live events run locally with `npm start`; Vercel serverless can't hold WebSockets).
- **Changed for the Final:**
  - Everything is under `/api/v1`.
  - Login takes `username` and returns `accessToken`. The test users are `student1` / `staff1`, password `pass1234`.
  - `/resources` is public and paginated.
  - `/bookings/mine` was added.
  - Invalid input returns 422.
  - pino logging with `x-correlation-id`.
  - Supertest tests.

| Method | URI | Notes |
|---|---|---|
| POST | `/api/v1/auth/login` | `{ username, password }` returns `{ accessToken, user: { role } }` |
| GET | `/api/v1/resources?page=&limit=&q=` | public, returns `{ data, meta: { page, limit, total, totalPages } }` |
| GET | `/api/v1/resources/:id` | public, 404 if not found |
| POST | `/api/v1/bookings` | student only; `{ roomId, startTime, endTime }` returns 201, 409 (overlap) or 422 (invalid) |
| GET | `/api/v1/bookings/mine` | student only |
| PATCH | `/api/v1/bookings/:id/status` | staff only, forward-only |
| GET | `/api/v1/bookings` | staff only (used by `/staff`) |

The midterm paths (`/api/rooms`, `/api/bookings/me`, e-mail logins) still work as aliases.

Frontend Route Handlers (backend-for-frontend): `/api/bookings`, `/api/rooms`, `/api/staff/bookings` (checks the role again on the server), `/api/health`, and `/api/auth/*` (NextAuth).

## Run locally

```bash
npm install && (cd backend && npm install)
cp .env.example .env.local          # API_BASE_URL=http://localhost:4000, then fill in NEXTAUTH_SECRET
cd backend && npm start             # API on http://localhost:4000/api/v1 (+ Socket.IO)
npm run build && npm start          # frontend on http://localhost:3000 (in a second terminal)
```

## Tests

```bash
npm test                    # Jest + RTL component tests (BookingForm, ResourceCard)
npx playwright install chromium
npm run test:e2e            # Playwright starts the API + frontend: student1 logs in, books, sees it (+ 409 rollback)
cd backend && npm test      # Supertest API tests (login, pagination, 401/403, 201/409/422, state machine)
```

## Observability

- `GET /api/health` returns `{ status, uptime, timestamp, dependencies: { api: { status: "up" | "down", latencyMs } } }`. It returns **200** when the API is reachable and **503** when it is down.
- `middleware.ts` reads `x-correlation-id`, or creates a UUID if there is none. It passes the ID on to the handlers and echoes it in the response header. Every pino log line includes `correlationId`. The frontend forwards the header to the API, which logs it with pino too, so one ID follows the request across both services.

```bash
curl -i -H "x-correlation-id: exam-FA23-BCS-006" https://csc337-lab-final-fa23-bcs-006.vercel.app/api/health
```

Evidence: `evidence/tests.png`, `evidence/logs.txt`, and `evidence/screenshots/`.

## Deploy (Vercel): two projects

| Project | Root | Environment variables (Vercel → Settings → Environment Variables) |
|---|---|---|
| `csc337-lab-final-fa23-bcs-006` (frontend) | repo root | `API_BASE_URL=https://csc337-api-fa23-bcs-006.vercel.app`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET` |
| `csc337-api-fa23-bcs-006` (API) | `backend/` | `JWT_SECRET` |

Note: the API keeps its data in memory, as in the midterm. On Vercel, the data resets when the function cold-starts.
