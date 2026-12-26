import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@/lib/types";

const secret = new TextEncoder().encode(
  process.env.API_JWT_SECRET ?? "dev-only-api-secret-change-me",
);

export interface ApiClaims {
  sub: string;
  username: string;
  role: Role;
}

export async function signAccessToken(claims: ApiClaims) {
  return new SignJWT({ username: claims.username, role: claims.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(secret);
}

/** Returns the caller's claims, or null when the bearer token is missing/invalid. */
export async function readBearer(req: Request): Promise<ApiClaims | null> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return {
      sub: String(payload.sub),
      username: String(payload.username),
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}

export function problem(status: number, message: string, extra?: Record<string, unknown>) {
  return Response.json({ statusCode: status, message, ...extra }, { status });
}
