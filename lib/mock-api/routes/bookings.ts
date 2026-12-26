import { nextId, overlaps, store } from "@/lib/mock-api/store";
import { problem, readBearer } from "@/lib/mock-api/auth";
import { requestLogger } from "@/lib/logger";
import type { Booking } from "@/lib/types";


const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// POST /api/v1/bookings   (student only) -> 201 | 409 overlap | 422 invalid
export async function POST(req: Request) {
  const log = requestLogger(req, { component: "api" });
  const caller = await readBearer(req);
  if (!caller) return problem(401, "Authentication required");
  if (caller.role !== "student") return problem(403, "Only students can create bookings");

  const body = (await req.json().catch(() => ({}))) as Partial<Booking>;
  const errors: Record<string, string> = {};
  if (!body.resourceId) errors.resourceId = "resourceId is required";
  if (!body.date || !DATE_RE.test(body.date)) errors.date = "date must be YYYY-MM-DD";
  if (!body.startTime || !TIME_RE.test(body.startTime)) errors.startTime = "startTime must be HH:MM";
  if (!body.endTime || !TIME_RE.test(body.endTime)) errors.endTime = "endTime must be HH:MM";
  if (!errors.startTime && !errors.endTime && body.startTime! >= body.endTime!)
    errors.endTime = "endTime must be after startTime";
  if (Object.keys(errors).length) return problem(422, "Validation failed", { errors });

  const room = store.rooms.find((r) => r.id === body.resourceId);
  if (!room) return problem(422, "Validation failed", { errors: { resourceId: "Unknown study room" } });
  if (!room.available) return problem(422, `${room.name} is closed for maintenance`);

  // Variant 2 business rule: a study room cannot have two bookings whose time slots overlap.
  const clash = store.bookings.find(
    (b) =>
      b.resourceId === room.id &&
      b.date === body.date &&
      overlaps(b.startTime, b.endTime, body.startTime!, body.endTime!),
  );
  if (clash) {
    log.warn({ resourceId: room.id, clashWith: clash.id }, "booking rejected: time slot overlaps");
    return problem(
      409,
      `Time slot overlaps: ${room.name} is already booked on ${clash.date} from ${clash.startTime} to ${clash.endTime}.`,
    );
  }

  const booking: Booking = {
    id: nextId("b"),
    resourceId: room.id,
    resourceName: room.name,
    userId: caller.sub,
    username: caller.username,
    date: body.date!,
    startTime: body.startTime!,
    endTime: body.endTime!,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  store.bookings.push(booking);
  log.info({ bookingId: booking.id, resourceId: room.id }, "booking created");
  return Response.json(booking, { status: 201 });
}

// GET /api/v1/bookings   (staff only) - all bookings, used by the staff page.
export async function GET(req: Request) {
  const caller = await readBearer(req);
  if (!caller) return problem(401, "Authentication required");
  if (caller.role !== "staff") return problem(403, "Staff only");
  return Response.json({ data: [...store.bookings].reverse() });
}
