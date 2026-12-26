import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { decode } from "next-auth/jwt";
import { cookies } from "next/headers";
import { apiUrl } from "@/lib/config";
import { logger } from "@/lib/logger";
import type { Role } from "@/lib/types";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 60 * 60 * 2 },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Campus account",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      // Calls the login endpoint of the API (POST /api/v1/auth/login).
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null;
        const res = await fetch(apiUrl("/auth/login"), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            username: credentials.username,
            password: credentials.password,
          }),
          cache: "no-store",
        });
        if (!res.ok) {
          logger.warn({ username: credentials.username, status: res.status }, "login rejected by API");
          return null;
        }
        const body = (await res.json()) as {
          accessToken: string;
          user: { id: string; username: string; name: string; role: Role };
        };
        return {
          id: body.user.id,
          name: body.user.name,
          username: body.user.username,
          role: body.user.role,
          accessToken: body.accessToken,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.username = user.username;
        token.accessToken = user.accessToken; // kept in the encrypted cookie only
      }
      return token;
    },
    async session({ session, token }) {
      // The session exposes the role, but never the API access token.
      session.user.role = token.role;
      session.user.username = token.username;
      return session;
    },
  },
};

/** Reads the decrypted NextAuth JWT inside Server Components / Server Actions. */
export async function getServerToken() {
  const jar = await cookies();
  const raw =
    jar.get("__Secure-next-auth.session-token")?.value ?? jar.get("next-auth.session-token")?.value;
  if (!raw) return null;
  try {
    return await decode({ token: raw, secret: process.env.NEXTAUTH_SECRET! });
  } catch {
    return null;
  }
}
