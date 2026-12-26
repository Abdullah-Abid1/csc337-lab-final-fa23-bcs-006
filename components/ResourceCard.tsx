import Link from "next/link";
import type { StudyRoom } from "@/lib/types";

export default function ResourceCard({ room }: { room: StudyRoom }) {
  return (
    <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold text-slate-900">{room.name}</h2>
        <span
          data-testid="availability"
          className={
            room.available
              ? "rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800"
              : "rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800"
          }
        >
          {room.available ? "Available" : "Unavailable"}
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-600">
        {room.building} · Floor {room.floor} · Seats {room.capacity}
      </p>
      <p className="mt-2 text-xs text-slate-500">{room.amenities.join(" · ")}</p>
      <Link
        href={`/resources/${room.id}`}
        className="mt-4 text-sm font-semibold text-indigo-700 hover:underline"
      >
        View details →
      </Link>
    </article>
  );
}
