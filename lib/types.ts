// Shapes returned by the Campus Resource Booking API (backend/, the Lab Mid API updated for the Final).
// Variant 2 (FA23-BCS-006 -> 6 % 4 = 2): Resource A = Study room, Booking B = Booking,
// 409 rule = "Time slot overlaps".

export type Role = "student" | "staff" | "admin";

export interface StudyRoom {
  id: string;
  name: string;
  building: string;
  floor: number;
  capacity: number;
  features: string[];
  isActive: boolean;
}

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

/** Forward-only order used by the staff page (cancelled is handled separately). */
export const STATUS_ORDER: BookingStatus[] = ["pending", "confirmed", "completed"];

export interface Booking {
  id: string;
  roomId: string;
  roomName: string;
  studentId: string;
  studentName: string;
  username: string;
  startTime: string; // ISO 8601
  endTime: string; // ISO 8601
  purpose?: string;
  status: BookingStatus;
  createdAt: string;
  optimistic?: boolean; // only set on the client during an optimistic update
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

/** What the booking form collects (date and times as typed). */
export interface BookingFormValues {
  roomId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
}

/** Body sent to POST /api/v1/bookings. Times are stored as UTC "wall clock" ISO strings. */
export interface NewBookingBody {
  roomId: string;
  startTime: string;
  endTime: string;
}

export function toBookingBody(v: BookingFormValues): NewBookingBody {
  return {
    roomId: v.roomId,
    startTime: `${v.date}T${v.startTime}:00.000Z`,
    endTime: `${v.date}T${v.endTime}:00.000Z`,
  };
}

/** "2027-01-15 · 10:00–12:00" from a booking's ISO times. */
export function formatSlot(b: Pick<Booking, "startTime" | "endTime">) {
  return `${b.startTime.slice(0, 10)} · ${b.startTime.slice(11, 16)}–${b.endTime.slice(11, 16)}`;
}
