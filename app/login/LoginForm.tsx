"use client";

import { getSession, signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

export default function LoginForm() {
  const params = useSearchParams();
  // Only allow same-site paths, to avoid an open redirect.
  const requested = params.get("callbackUrl") ?? "";
  const safeCallback = requested.startsWith("/") && !requested.startsWith("//") ? requested : null;
  const [error, setError] = useState<string | null>(
    params.get("error") === "staff_only" ? "That page is for staff only. Log in with a staff account." : null,
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setLoading(true);
    setError(null);
    const res = await signIn("credentials", {
      username: form.get("username"),
      password: form.get("password"),
      redirect: false,
    });
    setLoading(false);
    if (res?.ok) {
      const session = await getSession();
      const home = session?.user.role === "staff" ? "/staff" : "/dashboard";
      // Full navigation so no route prefetched while logged out (a redirect) is reused.
      window.location.assign(safeCallback ?? home);
    } else {
      setError("Invalid username or password.");
    }
  }

  const input =
    "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

  return (
    <section className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold">Log in</h1>
      <p className="mt-1 text-sm text-slate-600">Use student1 / pass1234 or staff1 / pass1234.</p>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="username" className="text-sm font-medium text-slate-700">Username</label>
          <input id="username" name="username" autoComplete="username" required className={input} />
        </div>
        <div>
          <label htmlFor="password" className="text-sm font-medium text-slate-700">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-rose-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Log in"}
        </button>
      </form>
    </section>
  );
}
