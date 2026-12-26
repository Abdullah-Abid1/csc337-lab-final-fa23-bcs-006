import type { NextRequest } from "next/server";
import { callApi, getRequestToken, relay } from "@/lib/bff";
import { requestLogger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// Staff data. The middleware already blocks non-staff from /staff, but this handler
// checks the role AGAIN on the server so it is safe even if called directly.
export async function GET(req: NextRequest) {
  const log = requestLogger(req, { component: "web" });
  const token = await getRequestToken(req);
  if (!token) return Response.json({ message: "Please log in" }, { status: 401 });
  if (token.role !== "staff") {
    log.warn({ user: token.username, role: token.role }, "non-staff user denied staff data");
    return Response.json({ message: "Staff only" }, { status: 403 });
  }
  return relay(await callApi(req, "/bookings", { accessToken: token.accessToken }));
}
