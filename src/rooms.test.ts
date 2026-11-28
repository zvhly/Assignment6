import { describe, expect, it } from "vitest";
import { checkAvailability } from "@/availability";
import {
  findAlternatives,
  INITIAL_ROOMS,
  roomIsAvailable,
  withBlocked,
} from "@/rooms";

const NOW = 540;

describe("INITIAL_ROOMS fixtures", () => {
  it("contains exactly 4 rooms with unique ids", () => {
    expect(INITIAL_ROOMS).toHaveLength(4);
    const ids = INITIAL_ROOMS.map((r) => r.id);
    expect(new Set(ids).size).toBe(4);
  });

  it("keeps Room 201 data unchanged", () => {
    const r201 = INITIAL_ROOMS.find((r) => r.id === "r201");
    expect(r201).toEqual({
      id: "r201",
      name: "Library Study Room 201",
      building: "Central Library",
      capacity: 8,
      bookings: [{ start: 600, end: 660 }],
      blocked: false,
    });
  });
});

describe("room independence", () => {
  it("is unavailable in r201 but available in r202 for 10:30-11:30", () => {
    const r201 = INITIAL_ROOMS.find((r) => r.id === "r201")!;
    const r202 = INITIAL_ROOMS.find((r) => r.id === "r202")!;

    const result201 = checkAvailability(
      630,
      690,
      NOW,
      r201.blocked,
      r201.bookings
    );
    const result202 = checkAvailability(
      630,
      690,
      NOW,
      r202.blocked,
      r202.bookings
    );

    expect(result201.kind).toBe("unavailable");
    expect(result202.kind).toBe("available");
  });

  it("reports the blocked reason for r310 (maintenance) at 12:00-13:00", () => {
    const r310 = INITIAL_ROOMS.find((r) => r.id === "r310")!;
    const result = checkAvailability(720, 780, NOW, r310.blocked, r310.bookings);

    expect(result.kind).toBe("unavailable");
    expect(result.kind === "unavailable" && result.reasons.join(" ")).toContain(
      "blocked"
    );
  });
});

describe("findAlternatives", () => {
  it("returns r202 and r105 but not r310 for r201 at 10:30-11:30", () => {
    const alternatives = findAlternatives(INITIAL_ROOMS, "r201", 630, 690, NOW);
    const ids = alternatives.map((r) => r.id).sort();

    expect(ids).toEqual(["r105", "r202"]);
  });

  it("never includes the selected room itself", () => {
    const alternatives = findAlternatives(INITIAL_ROOMS, "r105", 660, 720, NOW);
    expect(alternatives.some((r) => r.id === "r105")).toBe(false);
  });
});

describe("blocking", () => {
  it("blocks r105 without changing r201/r202/r310 or mutating the array", () => {
    const snapshot = JSON.parse(JSON.stringify(INITIAL_ROOMS));
    const updated = withBlocked(INITIAL_ROOMS, "r105", true);

    expect(updated.find((r) => r.id === "r105")?.blocked).toBe(true);
    expect(updated.find((r) => r.id === "r201")?.blocked).toBe(false);
    expect(updated.find((r) => r.id === "r202")?.blocked).toBe(false);
    expect(updated.find((r) => r.id === "r310")?.blocked).toBe(true);
    expect(INITIAL_ROOMS).toEqual(snapshot);
    expect(INITIAL_ROOMS).not.toBe(updated);
  });

  it("can unblock a room again without mutating the original", () => {
    const updated = withBlocked(INITIAL_ROOMS, "r310", false);

    expect(updated.find((r) => r.id === "r310")?.blocked).toBe(false);
    expect(INITIAL_ROOMS.find((r) => r.id === "r310")?.blocked).toBe(true);
  });
});

describe("immutability under repeated checks", () => {
  it("does not change any room's bookings when checks run repeatedly", () => {
    const snapshot = JSON.parse(JSON.stringify(INITIAL_ROOMS));

    for (let i = 0; i < 3; i++) {
      for (const room of INITIAL_ROOMS) {
        roomIsAvailable(room, 630, 690, NOW);
        findAlternatives(INITIAL_ROOMS, room.id, 630, 690, NOW);
      }
    }

    expect(INITIAL_ROOMS).toEqual(snapshot);
  });
});
