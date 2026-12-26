# Rendering decisions

Abdullah Abid · FA23-BCS-006 · Variant 2 (6 mod 4 = 2): Resource A = **Study room**, Booking B = **Booking**, 409 rule = **time slot overlaps**.

The shared layout (`app/layout.tsx`, `Navbar`, `Footer`) is a Server Component. Only the small
login/logout area in the navbar (`NavAuth`) and the `Providers` wrapper are Client Components, so the
layout does not read cookies and does not force every page to be dynamic.

| Page | Strategy | Reason |
|------|----------|--------|
| `/` | **SSG** (`dynamic = "force-static"`) | The landing page is the same for every visitor and has no data from the API, so it is built once into static HTML and served from the CDN. This is the fastest option. |
| `/resources` | **SSR**, dynamic and not cached (`dynamic = "force-dynamic"`, `fetch(..., { cache: "no-store" })`) | The output depends on each request's `?q=` search and `?page=` number, and room availability can change at any time. Rendering on the server per request gives fresh, crawlable HTML for every search/page combination. |
| `/resources/[id]` | **ISR** (`revalidate = 60`, on-demand via `generateStaticParams() => []`, `dynamicParams = true`) | A room's details (building, floor, capacity, amenities) rarely change. Each page is generated on its first request and then served from the cache, regenerated in the background at most every 60 seconds. An unknown id calls `notFound()` and shows the custom 404 (`app/resources/[id]/not-found.tsx`). |
| `/dashboard` | **Client Component** (`"use client"`, TanStack Query) | The data is private to the logged-in student and changes on every booking. It is fetched in the browser with TanStack Query (loading and error states, cache, an optimistic update with rollback). It is protected by the middleware, so it has no SEO value. |
| `/staff` | **SSR**, dynamic (`dynamic = "force-dynamic"`) | Reads the session cookie and checks the `staff` role again on the server before fetching all bookings with the staff token. It must never be cached or shared between users. |
| `/login` | SSG shell + Client Component form | The page shell is static. The form is a Client Component because it calls `signIn()` from `next-auth/react`. |
