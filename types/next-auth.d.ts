import type { DefaultSession } from "next-auth";
import type { Role } from "@/lib/types";

declare module "next-auth" {
  interface User {
    role: Role;
    username: string;
    accessToken: string;
  }
  interface Session {
    user: DefaultSession["user"] & { role: Role; username: string };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: Role;
    username: string;
    accessToken: string;
  }
}
