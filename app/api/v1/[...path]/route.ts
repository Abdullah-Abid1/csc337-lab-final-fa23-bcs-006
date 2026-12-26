// Mock of the midterm REST API, served from ONE catch-all Route Handler so that all of
// its in-memory state lives in a single serverless function on Vercel.
import * as login from "@/lib/mock-api/routes/login";
import * as resources from "@/lib/mock-api/routes/resources";
import * as resourceById from "@/lib/mock-api/routes/resource-by-id";
import * as bookings from "@/lib/mock-api/routes/bookings";
import * as bookingsMine from "@/lib/mock-api/routes/bookings-mine";
import * as bookingStatus from "@/lib/mock-api/routes/booking-status";
import { problem } from "@/lib/mock-api/auth";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };
type Handler = (req: Request, ctx: { params: Promise<{ id: string }> }) => Response | Promise<Response>;

function route(method: string, path: string[]): { handler?: Handler; id?: string } {
  const [a, b, c] = path;
  const n = path.length;
  if (a === "auth" && b === "login" && n === 2 && method === "POST") return { handler: login.POST };
  if (a === "resources" && n === 1 && method === "GET") return { handler: resources.GET };
  if (a === "resources" && n === 2 && method === "GET") return { handler: resourceById.GET, id: b };
  if (a === "bookings" && n === 1 && method === "POST") return { handler: bookings.POST };
  if (a === "bookings" && n === 1 && method === "GET") return { handler: bookings.GET };
  if (a === "bookings" && b === "mine" && n === 2 && method === "GET") return { handler: bookingsMine.GET };
  if (a === "bookings" && c === "status" && n === 3 && method === "PATCH") return { handler: bookingStatus.PATCH, id: b };
  return {};
}

async function dispatch(req: Request, ctx: Ctx) {
  const { path } = await ctx.params;
  const { handler, id } = route(req.method, path);
  if (!handler) return problem(404, `Cannot ${req.method} /api/v1/${path.join("/")}`);
  return handler(req, { params: Promise.resolve({ id: id ?? "" }) });
}

export { dispatch as GET, dispatch as POST, dispatch as PATCH };
