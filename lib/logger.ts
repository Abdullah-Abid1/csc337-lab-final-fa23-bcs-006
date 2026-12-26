import pino from "pino";

export const CORRELATION_HEADER = "x-correlation-id";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  base: { service: "campus-booking-web" },
  timestamp: pino.stdTimeFunctions.isoTime,
});

/**
 * Child logger bound to the request's correlation ID. The middleware guarantees the
 * header is present on every request (it copies it from the client or creates one),
 * so every log line written for that request carries the same ID.
 */
export function requestLogger(req: Request, extra?: Record<string, unknown>) {
  const correlationId = req.headers.get(CORRELATION_HEADER) ?? "missing";
  const url = new URL(req.url);
  return logger.child({ correlationId, method: req.method, path: url.pathname, ...extra });
}
