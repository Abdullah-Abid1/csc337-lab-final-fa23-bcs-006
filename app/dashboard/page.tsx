"use client";

// Client Component: data is per-user and changes on every booking, so it is fetched in the
// browser with TanStack Query (loading/error states, cache, optimistic updates).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useState } from "react";
import BookingForm from "@/components/BookingForm";
import StatusBadge from "@/components/StatusBadge";
import { formatSlot, toBookingBody, type Booking, type BookingFormValues, type StudyRoom } from "@/lib/types";

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.message ?? body.error ?? `Request failed (HTTP ${res.status})`);
  return body as T;
}

const BOOKINGS_KEY = ["bookings", "mine"] as const;

export default function DashboardPage() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [apiError, setApiError] = useState<string | null>(null);

  const bookings = useQuery({
    queryKey: BOOKINGS_KEY,
    queryFn: () => getJson<{ data: Booking[] }>("/api/bookings").then((r) => r.data),
  });

  const rooms = useQuery({
    queryKey: ["rooms"],
    queryFn: () => getJson<{ data: StudyRoom[] }>("/api/rooms").then((r) => r.data),
  });

  const createBooking = useMutation({
    mutationFn: (input: BookingFormValues) =>
      getJson<Booking>("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toBookingBody(input)),
      }),

    // Optimistic update: show the booking immediately...
    onMutate: async (input) => {
      setApiError(null);
      await queryClient.cancelQueries({ queryKey: BOOKINGS_KEY });
      const previous = queryClient.getQueryData<Booking[]>(BOOKINGS_KEY);
      const room = rooms.data?.find((r) => r.id === input.roomId);
      const optimistic: Booking = {
        ...toBookingBody(input),
        id: `temp-${Date.now()}`,
        roomName: room?.name ?? input.roomId,
        studentId: "me",
        studentName: session?.user.name ?? "me",
        username: session?.user.username ?? "me",
        status: "pending",
        createdAt: new Date().toISOString(),
        optimistic: true,
      };
      queryClient.setQueryData<Booking[]>(BOOKINGS_KEY, (old = []) => [optimistic, ...old]);
      return { previous };
    },

    // ...and roll it back if the API returns an error (409 overlap, 422, ...).
    onError: (err, _input, ctx) => {
      queryClient.setQueryData(BOOKINGS_KEY, ctx?.previous);
      // For a 409 this is the exact message returned by the API ("Time slot overlaps: ...").
      setApiError(err.message);
    },

    onSettled: () => queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY }),
  });

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My bookings</h1>
        <p className="text-sm text-slate-600">
          Signed in as {session?.user.name ?? "…"}. Book a study room below.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold">New booking</h2>
          {rooms.isPending ? (
            <p className="text-sm text-slate-500">Loading rooms…</p>
          ) : rooms.isError ? (
            <p role="alert" className="text-sm text-rose-700">Could not load rooms: {rooms.error.message}</p>
          ) : (
            <BookingForm
              rooms={rooms.data}
              pending={createBooking.isPending}
              apiError={apiError}
              onSubmit={(input) => createBooking.mutate(input)}
            />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold">Your bookings</h2>
          {bookings.isPending ? (
            <div role="status" className="space-y-2" aria-label="Loading bookings">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
              ))}
              <p className="text-sm text-slate-500">Loading your bookings…</p>
            </div>
          ) : bookings.isError ? (
            <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
              <p>Could not load your bookings: {bookings.error.message}</p>
              <button onClick={() => bookings.refetch()} className="mt-2 font-semibold underline">
                Try again
              </button>
            </div>
          ) : bookings.data.length === 0 ? (
            <p className="text-sm text-slate-500">You have no bookings yet.</p>
          ) : (
            <ul data-testid="booking-list" className="divide-y divide-slate-100">
              {bookings.data.map((b) => (
                <li
                  key={b.id}
                  data-testid="booking-item"
                  className={`flex items-center justify-between gap-3 py-3 ${b.optimistic ? "opacity-60" : ""}`}
                >
                  <div>
                    <p className="font-medium">{b.roomName}</p>
                    <p className="text-sm text-slate-600">
                      {formatSlot(b)}
                    </p>
                  </div>
                  {b.optimistic ? (
                    <span className="text-xs text-slate-500">Saving…</span>
                  ) : (
                    <StatusBadge status={b.status} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
