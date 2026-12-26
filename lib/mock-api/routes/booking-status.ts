import { STATUS_ORDER, store } from "@/lib/mock-api/store";
import { problem, readBearer } from "@/lib/mock-api/auth";
import { requestLogger } from "@/lib/logger";
import type { BookingStatus } from "@/lib/types";


// PATCH /api/v1/bookings/:id/status   (staff only, forward-only: pending -> confirmed -> completed)
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const log = requestLogger(req, { component: "api" });
  const caller = await readBearer(req);
  if (!caller) return problem(401, "Authentication required");
  if (caller.role !== "staff") return problem(403, "Staff only");

  const { id } = await ctx.params;
  const booking = store.bookings.find((b) => b.id === id);
  if (!booking) return problem(404, `Booking '${id}' was not found`);

  const { status } = (await req.json().catch(() => ({}))) as { status?: BookingStatus };
  const from = STATUS_ORDER.indexOf(booking.status);
  const to = status ? STATUS_ORDER.indexOf(status) : -1;
  if (to === -1) return problem(422, `status must be one of ${STATUS_ORDER.join(", ")}`);
  if (to <= from) return problem(409, `Status can only move forward (current: ${booking.status})`);

  booking.status = status!;
  log.info({ bookingId: id, status }, "booking status changed");
  return Response.json(booking);
}
