// Variant 2 (FA23-BCS-006 -> 6 % 4 = 2): Resource A = Study room, Booking B = Booking,
// 409 rule = "Time slot overlaps".

export type Role = "student" | "staff";

export interface User {
  id: string;
  username: string;
  name: string;
  role: Role;
}

export interface StudyRoom {
  id: string;
  name: string;
  building: string;
  floor: number;
  capacity: number;
  amenities: string[];
  available: boolean;
}

export type BookingStatus = "pending" | "confirmed" | "completed";

/** Forward-only order of booking statuses. */
export const STATUS_ORDER: BookingStatus[] = ["pending", "confirmed", "completed"];

export interface Booking {
  id: string;
  resourceId: string;
  resourceName: string;
  userId: string;
  username: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  status: BookingStatus;
  createdAt: string;
  optimistic?: boolean; // only set on the client during an optimistic update
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface NewBookingInput {
  resourceId: string;
  date: string;
  startTime: string;
  endTime: string;
}
