import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const CORRELATION_HEADER = "x-correlation-id";

export async function middleware(req: NextRequest) {
  // 1) Correlation ID: reuse the client's x-correlation-id or create one.
  const correlationId = req.headers.get(CORRELATION_HEADER) || crypto.randomUUID();
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set(CORRELATION_HEADER, correlationId); // visible to Route Handlers / loggers

  // 2) Route protection.
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/staff")) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      const login = new URL("/login", req.url);
      login.searchParams.set("callbackUrl", pathname);
      return withId(NextResponse.redirect(login), correlationId);
    }
    if (pathname.startsWith("/staff") && token.role !== "staff") {
      const denied = new URL("/login", req.url);
      denied.searchParams.set("error", "staff_only");
      return withId(NextResponse.redirect(denied), correlationId);
    }
  }

  return withId(NextResponse.next({ request: { headers: requestHeaders } }), correlationId);
}

function withId(res: NextResponse, id: string) {
  res.headers.set(CORRELATION_HEADER, id);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
