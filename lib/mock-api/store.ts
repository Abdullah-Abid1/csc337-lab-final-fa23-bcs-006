// In-memory store that stands in for the midterm REST API (Campus Resource Booking Service).
// It is only used by the routes under app/api/v1/*. The frontend never imports it directly:
// it always goes through API_BASE_URL, so the real midterm API can be swapped in via env.
import type { Booking, StudyRoom, User } from "@/lib/types";
export { STATUS_ORDER } from "@/lib/types";

interface StoredUser extends User {
  password: string;
}

interface Store {
  users: StoredUser[];
  rooms: StudyRoom[];
  bookings: Booking[];
  seq: number;
}

function seed(): Store {
  const buildings = ["Library", "CS Block", "Academic Block 2", "Student Centre"];
  const amenities = [
    ["Whiteboard", "Wi-Fi"],
    ["Projector", "Whiteboard", "Wi-Fi"],
    ["Wi-Fi", "Power sockets"],
    ["Smart TV", "Wi-Fi", "Whiteboard"],
  ];
  const rooms: StudyRoom[] = Array.from({ length: 14 }, (_, i) => {
    const n = i + 1;
    return {
      id: `room-${n}`,
      name: `Study Room ${String(n).padStart(2, "0")}`,
      building: buildings[i % buildings.length],
      floor: (i % 3) + 1,
      capacity: [4, 6, 8, 10][i % 4],
      amenities: amenities[i % amenities.length],
      available: n % 5 !== 0, // rooms 5 and 10 are closed for maintenance
    };
  });

  return {
    users: [
      { id: "u-1", username: "student1", password: "pass1234", name: "Student One", role: "student" },
      { id: "u-2", username: "student2", password: "pass1234", name: "Student Two", role: "student" },
      { id: "u-3", username: "staff1", password: "pass1234", name: "Staff One", role: "staff" },
    ],
    rooms,
    bookings: [
      {
        id: "b-1",
        resourceId: "room-1",
        resourceName: "Study Room 01",
        userId: "u-1",
        username: "student1",
        date: "2027-01-15",
        startTime: "10:00",
        endTime: "12:00",
        status: "confirmed",
        createdAt: new Date("2026-12-20T09:00:00Z").toISOString(),
      },
      {
        id: "b-2",
        resourceId: "room-2",
        resourceName: "Study Room 02",
        userId: "u-2",
        username: "student2",
        date: "2027-01-15",
        startTime: "14:00",
        endTime: "15:00",
        status: "pending",
        createdAt: new Date("2026-12-21T09:00:00Z").toISOString(),
      },
    ],
    seq: 3,
  };
}

// Keep one store per server process (survives hot reload in dev).
const g = globalThis as unknown as { __campusStore?: Store };
export const store: Store = g.__campusStore ?? (g.__campusStore = seed());

export function nextId(prefix: string) {
  return `${prefix}-${store.seq++}`;
}

export function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Two slots overlap when one starts before the other ends (touching ends do not overlap). */
export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}
