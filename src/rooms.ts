import { checkAvailability, type Booking } from "@/availability";

export type Room = {
  id: string;
  name: string;
  building: string;
  capacity: number;
  bookings: Booking[];
  blocked: boolean;
};

export const INITIAL_ROOMS: Room[] = [
  {
    id: "r201",
    name: "Library Study Room 201",
    building: "Central Library",
    capacity: 8,
    bookings: [{ start: 600, end: 660 }],
    blocked: false,
  },
  {
    id: "r202",
    name: "Library Study Room 202",
    building: "Central Library",
    capacity: 4,
    bookings: [{ start: 780, end: 840 }],
    blocked: false,
  },
  {
    id: "r105",
    name: "Computer Lab 105",
    building: "Engineering Block",
    capacity: 20,
    bookings: [],
    blocked: false,
  },
  {
    id: "r310",
    name: "Seminar Room 310",
    building: "Main Building",
    capacity: 30,
    bookings: [],
    blocked: true,
  },
];

export function roomIsAvailable(
  room: Room,
  start: number,
  end: number,
  now: number
): boolean {
  return (
    checkAvailability(start, end, now, room.blocked, room.bookings).kind ===
    "available"
  );
}

export function findAlternatives(
  rooms: Room[],
  selectedId: string,
  start: number,
  end: number,
  now: number
): Room[] {
  return rooms.filter(
    (room) => room.id !== selectedId && roomIsAvailable(room, start, end, now)
  );
}

export function withBlocked(
  rooms: Room[],
  id: string,
  blocked: boolean
): Room[] {
  return rooms.map((room) => (room.id === id ? { ...room, blocked } : room));
}
