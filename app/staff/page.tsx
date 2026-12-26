import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import StatusBadge from "@/components/StatusBadge";
import { getServerToken } from "@/lib/auth";
import { apiUrl } from "@/lib/config";
import { STATUS_ORDER, formatSlot, type Booking } from "@/lib/types";

export const metadata = { title: "Staff" };
// SSR (dynamic): reads the session cookie and shows live data for staff only.
export const dynamic = "force-dynamic";

async function requireStaff() {
  // Server-side role check, done again here so we do not rely only on the middleware.
  const token = await getServerToken();
  if (!token) redirect("/login?callbackUrl=/staff");
  if (token.role !== "staff") redirect("/login?error=staff_only");
  return token;
}

async function advanceStatus(formData: FormData) {
  "use server";
  const token = await requireStaff();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  await fetch(apiUrl(`/bookings/${encodeURIComponent(id)}/status`), {
    method: "PATCH",
    headers: { "content-type": "application/json", authorization: `Bearer ${token.accessToken}` },
    body: JSON.stringify({ status }),
    cache: "no-store",
  });
  revalidatePath("/staff");
}

export default async function StaffPage() {
  const token = await requireStaff();
  const res = await fetch(apiUrl("/bookings"), {
    headers: { authorization: `Bearer ${token.accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load bookings (HTTP ${res.status})`);
  const { data } = (await res.json()) as { data: Booking[] };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Staff · all bookings</h1>
        <p className="text-sm text-slate-600">Status can only move forward: pending → confirmed → completed.</p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Room</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Slot</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.map((b) => {
              const i = STATUS_ORDER.indexOf(b.status);
              const next = i === -1 ? undefined : STATUS_ORDER[i + 1]; // cancelled/completed: no action
              return (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-medium">{b.roomName}</td>
                  <td className="px-4 py-3">{b.username}</td>
                  <td className="px-4 py-3">
                    {formatSlot(b)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3">
                    {next ? (
                      <form action={advanceStatus}>
                        <input type="hidden" name="id" value={b.id} />
                        <input type="hidden" name="status" value={next} />
                        <button className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold hover:bg-slate-50">
                          Mark {next}
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
