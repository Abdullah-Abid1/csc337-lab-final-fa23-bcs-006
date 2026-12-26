import { store } from "@/lib/mock-api/store";
import { problem } from "@/lib/mock-api/auth";


// GET /api/v1/resources/:id   (public, 404 if not found)
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const room = store.rooms.find((r) => r.id === id);
  if (!room) return problem(404, `Study room '${id}' was not found`);
  return Response.json(room);
}
