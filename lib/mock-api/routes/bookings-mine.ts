import { store } from "@/lib/mock-api/store";
import { problem, readBearer } from "@/lib/mock-api/auth";


// GET /api/v1/bookings/mine   (student only)
export async function GET(req: Request) {
  const caller = await readBearer(req);
  if (!caller) return problem(401, "Authentication required");
  if (caller.role !== "student") return problem(403, "Only students have bookings");
  const data = store.bookings.filter((b) => b.userId === caller.sub).reverse();
  return Response.json({ data });
}
