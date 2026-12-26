import type { NextRequest } from "next/server";
import { callApi, getRequestToken, relay } from "@/lib/bff";
import { requestLogger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// GET /api/bookings -> API GET /bookings/mine
export async function GET(req: NextRequest) {
  const token = await getRequestToken(req);
  if (!token) return Response.json({ message: "Please log in" }, { status: 401 });
  return relay(await callApi(req, "/bookings/mine", { accessToken: token.accessToken }));
}

// POST /api/bookings -> API POST /bookings (201 / 409 / 422 are relayed as-is)
export async function POST(req: NextRequest) {
  const log = requestLogger(req, { component: "web" });
  const token = await getRequestToken(req);
  if (!token) return Response.json({ message: "Please log in" }, { status: 401 });
  const body = await req.text();
  const res = await callApi(req, "/bookings", {
    method: "POST",
    body,
    accessToken: token.accessToken,
  });
  log.info({ status: res.status, user: token.username }, "create booking forwarded to API");
  return relay(res);
}
