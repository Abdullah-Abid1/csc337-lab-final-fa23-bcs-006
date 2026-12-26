"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export default function NavAuth() {
  const { data: session, status } = useSession();

  if (status === "loading") return <span className="text-sm text-slate-400">…</span>;

  if (!session) {
    return (
      <Link href="/login" className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700">
        Log in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      {session.user.role === "staff" && (
        <Link href="/staff" prefetch={false} className="font-medium text-slate-700 hover:text-indigo-700">
          Staff
        </Link>
      )}
      <span className="text-slate-600">
        {session.user.username}{" "}
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs uppercase text-slate-500">
          {session.user.role}
        </span>
      </span>
      <button
        onClick={() => signOut({ callbackUrl: "/" })}
        className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
      >
        Log out
      </button>
    </div>
  );
}
