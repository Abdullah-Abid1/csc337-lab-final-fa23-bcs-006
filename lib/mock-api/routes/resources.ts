import { store } from "@/lib/mock-api/store";
import { requestLogger } from "@/lib/logger";


// GET /api/v1/resources?page=&limit=&q=   (public)
export function GET(req: Request) {
  const log = requestLogger(req, { component: "api" });
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 6));
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();

  const filtered = q
    ? store.rooms.filter((r) =>
        [r.name, r.building, ...r.amenities].some((f) => f.toLowerCase().includes(q)),
      )
    : store.rooms;

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const data = filtered.slice((page - 1) * limit, page * limit);
  log.info({ q, page, limit, total }, "listed resources");
  return Response.json({ data, meta: { page, limit, total, totalPages } });
}
