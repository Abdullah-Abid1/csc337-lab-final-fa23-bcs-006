import { store } from "@/lib/mock-api/store";
import { problem, signAccessToken } from "@/lib/mock-api/auth";
import { requestLogger } from "@/lib/logger";

export async function POST(req: Request) {
  const log = requestLogger(req, { component: "api" });
  const body = await req.json().catch(() => ({}));
  const { username, password } = body as { username?: string; password?: string };
  if (!username || !password) return problem(422, "username and password are required");

  const user = store.users.find((u) => u.username === username && u.password === password);
  if (!user) {
    log.warn({ username }, "invalid credentials");
    return problem(401, "Invalid username or password");
  }

  const accessToken = await signAccessToken({ sub: user.id, username: user.username, role: user.role });
  log.info({ username, role: user.role }, "user logged in");
  return Response.json({
    accessToken,
    user: { id: user.id, username: user.username, name: user.name, role: user.role },
  });
}
