# Campus Resource Booking Service: Next.js frontend

CSC337 Advanced Web Technologies, Lab Final Term Exam. **Abdullah Abid, FA23-BCS-006.**

- **Live (Vercel):** https://csc337-lab-final-fa23-bcs-006.vercel.app
- **Health check:** https://csc337-lab-final-fa23-bcs-006.vercel.app/api/health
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

## API

The frontend talks to the midterm REST API through **`API_BASE_URL`** (an environment variable, never committed).
The repo also contains a mock of that API under `app/api/v1/*`, with the same endpoints, an in-memory
store, and JWT access tokens. That way the app can run and be deployed on its own: set `API_BASE_URL` to the
app's own URL. To use the real midterm API, set `API_BASE_URL` to its URL instead.

| Method | URI | Notes |
|---|---|---|
| POST | `/api/v1/auth/login` | `{ username, password }` returns `{ accessToken, user: { role } }` |
| GET | `/api/v1/resources?page=&limit=&q=` | public, returns `{ data, meta }` |
| GET | `/api/v1/resources/:id` | public, 404 if not found |
| POST | `/api/v1/bookings` | student only, returns 201, 409 (overlap) or 422 (invalid) |
| GET | `/api/v1/bookings/mine` | student only |
| PATCH | `/api/v1/bookings/:id/status` | staff only, forward-only: pending → confirmed → completed |
| GET | `/api/v1/bookings` | staff only (extra endpoint, used by the staff page) |

Frontend Route Handlers (backend-for-frontend): `/api/bookings`, `/api/rooms`, `/api/staff/bookings` (checks the role again on the server), `/api/health`, and `/api/auth/*` (NextAuth).

Test users: `student1 / pass1234`, `student2 / pass1234`, `staff1 / pass1234`.

## Run locally

```bash
npm install
cp .env.example .env.local     # then fill in the two secrets
npm run build && npm start     # http://localhost:3000
```

## Tests

```bash
npm test            # Jest + RTL component tests (BookingForm, ResourceCard)
npx playwright install chromium
npm run test:e2e    # Playwright: student1 logs in, books a room, and sees it in the list (+ 409 rollback)
```

## Observability

- `GET /api/health` returns `{ status, uptime, timestamp, dependencies: { api: { status: "up" | "down", latencyMs } } }`. It returns **200** when the API is reachable and **503** when it is down.
- `middleware.ts` reads `x-correlation-id` from the request, or creates a UUID if there is none. It passes the ID on to the handlers and echoes it in the response header. Every pino log line for that request includes `correlationId`.

```bash
curl -i -H "x-correlation-id: exam-FA23-BCS-006" https://<your-app>.vercel.app/api/health
```

Evidence: `evidence/tests.png`, `evidence/logs.txt`, and `evidence/screenshots/`.

## Deploy (Vercel)

Import the GitHub repo in Vercel. In **Settings → Environment Variables**, add:

| Name | Value |
|---|---|
| `API_BASE_URL` | `https://<your-app>.vercel.app` (or the real midterm API URL) |
| `NEXTAUTH_URL` | `https://<your-app>.vercel.app` |
| `NEXTAUTH_SECRET` | a long random string |
| `API_JWT_SECRET` | another long random string |

Then redeploy. Note: the mock API keeps its data in memory. On Vercel, each serverless instance has its own
copy, and the data resets on a cold start.
