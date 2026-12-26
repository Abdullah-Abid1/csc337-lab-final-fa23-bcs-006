// Backend-for-frontend helpers: Route Handlers under /api/* (not /api/v1) call the
// API with the user's access token, which stays on the server inside the NextAuth JWT.
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { apiUrl } from "@/lib/config";
import { CORRELATION_HEADER } from "@/lib/logger";

export async function getRequestToken(req: NextRequest) {
  return getToken({ req, secret: process.env.NEXTAUTH_SECRET });
}

export async function callApi(
  req: Request,
  path: string,
  init: RequestInit & { accessToken?: string } = {},
) {
  const { accessToken, headers, ...rest } = init;
  return fetch(apiUrl(path), {
    ...rest,
    cache: "no-store",
    headers: {
      "content-type": "application/json",
      [CORRELATION_HEADER]: req.headers.get(CORRELATION_HEADER) ?? "",
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
  });
}

/** Pass the API's status code and JSON body straight through to the browser. */
export async function relay(res: Response) {
  const body = await res.json().catch(() => ({ message: res.statusText }));
  return Response.json(body, { status: res.status });
}
