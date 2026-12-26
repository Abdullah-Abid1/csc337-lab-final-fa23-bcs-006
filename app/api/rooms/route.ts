import type { NextRequest } from "next/server";
import { callApi, relay } from "@/lib/bff";

export const dynamic = "force-dynamic";

// GET /api/rooms -> API GET /resources (all rooms, used by the booking form dropdown)
export async function GET(req: NextRequest) {
  return relay(await callApi(req, "/resources?limit=50"));
}
