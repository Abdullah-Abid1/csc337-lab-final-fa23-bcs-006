"use client";

import { useState } from "react";
import type { NewBookingInput, StudyRoom } from "@/lib/types";

interface Props {
  rooms: StudyRoom[];
  onSubmit: (input: NewBookingInput) => void;
  pending?: boolean;
  /** Message returned by the API (for example the 409 "Time slot overlaps" message). */
  apiError?: string | null;
}

export function validateBooking(v: NewBookingInput): string | null {
  if (!v.resourceId || !v.date || !v.startTime || !v.endTime)
    return "Please fill in all fields: study room, date, start time and end time.";
  if (v.startTime >= v.endTime) return "End time must be after the start time.";
  return null;
}

export default function BookingForm({ rooms, onSubmit, pending, apiError }: Props) {
  const [values, setValues] = useState<NewBookingInput>({
    resourceId: "",
    date: "",
    startTime: "",
    endTime: "",
  });
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof NewBookingInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validateBooking(values);
    setError(problem);
    if (!problem) onSubmit(values);
  }

  const input =
    "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-label="Create booking">
      <div>
        <label htmlFor="resourceId" className="text-sm font-medium text-slate-700">Study room</label>
        <select id="resourceId" value={values.resourceId} onChange={set("resourceId")} className={input}>
          <option value="">Choose a study room…</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id} disabled={!r.available}>
              {r.name} ({r.building}){r.available ? "" : " - unavailable"}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="date" className="text-sm font-medium text-slate-700">Date</label>
        <input id="date" type="date" value={values.date} onChange={set("date")} className={input} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="startTime" className="text-sm font-medium text-slate-700">Start time</label>
          <input id="startTime" type="time" value={values.startTime} onChange={set("startTime")} className={input} />
        </div>
        <div>
          <label htmlFor="endTime" className="text-sm font-medium text-slate-700">End time</label>
          <input id="endTime" type="time" value={values.endTime} onChange={set("endTime")} className={input} />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-rose-700">
          {error}
        </p>
      )}
      {apiError && !error && (
        <div role="alert" data-testid="api-error" className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
          <p className="font-semibold">Booking not created</p>
          <p className="mt-1">{apiError}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        {pending ? "Booking…" : "Book room"}
      </button>
    </form>
  );
}
