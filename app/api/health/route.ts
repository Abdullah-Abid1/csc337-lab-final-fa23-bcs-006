import { apiUrl } from "@/lib/config";
import { CORRELATION_HEADER, requestLogger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// GET /api/health -> 200 when the API is reachable, 503 when it is down.
export async function GET(req: Request) {
  const log = requestLogger(req, { component: "health" });
  log.info("health check started");

  let api: { status: "up" | "down"; latencyMs: number; error?: string };
  const started = Date.now();
  try {
    const res = await fetch(apiUrl("/resources?limit=1"), {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
      headers: { [CORRELATION_HEADER]: req.headers.get(CORRELATION_HEADER) ?? "" },
    });
    api = res.ok
      ? { status: "up", latencyMs: Date.now() - started }
      : { status: "down", latencyMs: Date.now() - started, error: `HTTP ${res.status}` };
  } catch (err) {
    api = { status: "down", latencyMs: Date.now() - started, error: (err as Error).message };
  }

  const healthy = api.status === "up";
  const body = {
    status: healthy ? "ok" : "degraded",
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    dependencies: { api },
  };

  if (healthy) log.info({ api }, "dependency check passed");
  else log.error({ api }, "dependency check failed: API unreachable");
  log.info({ statusCode: healthy ? 200 : 503 }, "health check completed");

  return Response.json(body, {
    status: healthy ? 200 : 503,
    headers: { "cache-control": "no-store" },
  });
}
