import Link from "next/link";
import { notFound } from "next/navigation";
import { apiUrl } from "@/lib/config";
import type { StudyRoom } from "@/lib/types";

// ISR: room details (name, building, capacity, amenities) change rarely, so the page is
// cached and regenerated in the background at most once every 60 seconds.
export const revalidate = 60;
// No room ids are pre-rendered at build time (the API is not running during the build);
// each page is generated on its first request and then served from the ISR cache.
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

async function getRoom(id: string): Promise<StudyRoom | null> {
  const res = await fetch(apiUrl(`/resources/${encodeURIComponent(id)}`), {
    next: { revalidate: 60 },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load study room (HTTP ${res.status})`);
  return res.json();
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const room = await getRoom((await params).id);
  return { title: room?.name ?? "Room not found" };
}

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const room = await getRoom(id);
  if (!room) notFound(); // -> app/resources/[id]/not-found.tsx

  return (
    <article className="space-y-6">
      <Link href="/resources" className="text-sm text-indigo-700 hover:underline">
        ← All study rooms
      </Link>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">{room.name}</h1>
          <span
            className={
              room.isActive
                ? "rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-800"
                : "rounded-full bg-rose-100 px-3 py-1 text-sm font-semibold text-rose-800"
            }
          >
            {room.isActive ? "Available" : "Unavailable (maintenance)"}
          </span>
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs uppercase text-slate-500">Building</dt>
            <dd className="font-medium">{room.building}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Floor</dt>
            <dd className="font-medium">{room.floor}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Capacity</dt>
            <dd className="font-medium">{room.capacity} seats</dd>
          </div>
        </dl>
        <h2 className="mt-6 text-sm font-semibold text-slate-700">Amenities</h2>
        <ul className="mt-2 flex flex-wrap gap-2">
          {room.features.map((a) => (
            <li key={a} className="rounded-full bg-slate-100 px-3 py-1 text-sm capitalize text-slate-700">
              {a}
            </li>
          ))}
        </ul>
        {room.isActive && (
          <Link
            href="/dashboard"
            className="mt-6 inline-block rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
          >
            Book this room
          </Link>
        )}
      </div>
      <p className="text-xs text-slate-500">Page generated at {new Date().toISOString()} (ISR, revalidate = 60 s)</p>
    </article>
  );
}
