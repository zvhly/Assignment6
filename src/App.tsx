import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock,
  DoorOpen,
  CheckCircle2,
  XCircle,
  CalendarClock,
  Info,
  Building2,
  Sparkles,
  AlertTriangle,
  Lock,
  ShieldAlert,
  Users,
} from "lucide-react";
import {
  checkAvailability,
  labelToMinutes,
  minutesToLabel,
  type Result,
} from "@/availability";
import { explainAvailability, type ExplainOutcome } from "@/explain";
import { findAlternatives, INITIAL_ROOMS, withBlocked, type Room } from "@/rooms";

const NOW = 540;

function getInitialView(): "user" | "admin" {
  return window.location.hash === "#admin" ? "admin" : "user";
}

export default function App() {
  const [view, setView] = useState<"user" | "admin">(getInitialView);

  useEffect(() => {
    const onHashChange = () => setView(getInitialView());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const [rooms, setRooms] = useState<Room[]>(INITIAL_ROOMS);

  function switchView(next: "user" | "admin") {
    setView(next);
    window.location.hash = next === "admin" ? "#admin" : "";
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <header className="mb-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-teal-600">
              <Building2 className="h-5 w-5" />
              <span className="text-sm font-semibold uppercase tracking-wider">
                Smart Campus
              </span>
            </div>
            <div
              role="tablist"
              aria-label="View"
              className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
            >
              <button
                type="button"
                role="tab"
                aria-selected={view === "user"}
                onClick={() => switchView("user")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                  view === "user"
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                Check a room
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === "admin"}
                onClick={() => switchView("admin")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                  view === "admin"
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                Admin (demo)
              </button>
            </div>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Room Availability Checker
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Prototype v2 · Check whether a room is free for your requested time.
          </p>
        </header>

        {view === "user" ? (
          <UserView rooms={rooms} />
        ) : (
          <AdminView rooms={rooms} setRooms={setRooms} />
        )}
      </div>
    </div>
  );
}

function UserView({ rooms }: { rooms: Room[] }) {
  const [selectedId, setSelectedId] = useState<string>("r201");
  const [startLabel, setStartLabel] = useState("");
  const [endLabel, setEndLabel] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [explanation, setExplanation] = useState<ExplainOutcome | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);

  const selectedRoom =
    rooms.find((r) => r.id === selectedId) ?? rooms[0] ?? null;

  const startMin = useMemo(
    () => (startLabel ? labelToMinutes(startLabel) : null),
    [startLabel]
  );
  const endMin = useMemo(
    () => (endLabel ? labelToMinutes(endLabel) : null),
    [endLabel]
  );

  const inputValid =
    startMin !== null &&
    endMin !== null &&
    startMin >= 0 &&
    startMin < endMin &&
    endMin <= 1440;

  const alternatives = useMemo(() => {
    if (!selectedRoom || result?.kind !== "unavailable") return null;
    if (startMin === null || endMin === null) return null;
    return findAlternatives(rooms, selectedRoom.id, startMin, endMin, NOW);
  }, [rooms, selectedRoom, result, startMin, endMin]);

  function handleCheck() {
    if (startMin === null || endMin === null) {
      setResult({
        kind: "unavailable",
        reasons: ["Please enter valid start and end times."],
      });
      return;
    }
    setExplanation(null);
    if (!selectedRoom) return;
    setResult(
      checkAvailability(
        startMin,
        endMin,
        NOW,
        selectedRoom.blocked,
        selectedRoom.bookings
      )
    );
  }

  const handleExplain = useCallback(async () => {
    if (!result || !selectedRoom) return;
    setExplainLoading(true);
    try {
      const outcome = await explainAvailability({
        roomLabel: selectedRoom.name,
        start: startMin!,
        end: endMin!,
        result,
      });
      setExplanation(outcome);
    } finally {
      setExplainLoading(false);
    }
  }, [result, selectedRoom, startMin, endMin]);

  function handleReset() {
    setStartLabel("");
    setEndLabel("");
    setResult(null);
    setExplanation(null);
  }

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">Rooms</h2>
        <p className="mt-1 text-sm text-slate-500">
          Select a room to check it against your time.
        </p>

        <ul className="mt-4 space-y-3">
          {rooms.map((room) => {
            const isSelected = room.id === selectedRoom?.id;
            return (
              <li key={room.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(room.id);
                    setResult(null);
                    setExplanation(null);
                  }}
                  aria-pressed={isSelected}
                  className={`w-full rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 ${
                    isSelected
                      ? "border-teal-500 bg-teal-50/60 ring-1 ring-teal-500"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`rounded-xl p-2.5 ${
                          isSelected
                            ? "bg-teal-100 text-teal-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <DoorOpen className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">
                          {room.name}
                        </p>
                        <p className="text-sm text-slate-500">{room.building}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
                          <Users className="h-3.5 w-3.5" />
                          {room.capacity} people
                        </p>
                        <p className="mt-0.5 text-sm text-slate-500">
                          Bookings:{" "}
                          {room.bookings.length === 0
                            ? "None"
                            : room.bookings
                                .map(
                                  (b) =>
                                    `${minutesToLabel(b.start)}–${minutesToLabel(
                                      b.end
                                    )}`
                                )
                                .join(", ")}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                        room.blocked
                          ? "bg-red-50 text-red-600"
                          : "bg-emerald-50 text-emerald-600"
                      }`}
                    >
                      {room.blocked ? "Blocked (maintenance)" : "Open"}
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {selectedRoom && (
        <>
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-teal-50 p-2.5 text-teal-600">
                  <DoorOpen className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {selectedRoom.name}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {selectedRoom.building}
                  </p>
                  <p className="text-sm text-slate-500">
                    Capacity: {selectedRoom.capacity} people
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                  selectedRoom.blocked
                    ? "bg-red-50 text-red-600"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                {selectedRoom.blocked ? "Blocked (maintenance)" : "Open"}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoTile
                icon={<Clock className="h-4 w-4" />}
                label="Current time"
                value={minutesToLabel(NOW)}
                hint={`${NOW} min after midnight`}
              />
              <InfoTile
                icon={<CalendarClock className="h-4 w-4" />}
                label="Existing bookings"
                value={
                  selectedRoom.bookings.length === 0
                    ? "None"
                    : selectedRoom.bookings
                        .map(
                          (b) =>
                            `${minutesToLabel(b.start)}–${minutesToLabel(b.end)}`
                        )
                        .join(", ")
                }
                hint={`${selectedRoom.bookings.length} booking${
                  selectedRoom.bookings.length === 1 ? "" : "s"
                }`}
              />
            </div>
          </section>

          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="text-base font-semibold text-slate-900">
              Check a time
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Enter a start and end time (24-hour). Max duration 120 minutes.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TimeField
                id="start"
                label="Start time"
                value={startLabel}
                onChange={(v) => {
                  setStartLabel(v);
                  setResult(null);
                  setExplanation(null);
                }}
              />
              <TimeField
                id="end"
                label="End time"
                value={endLabel}
                onChange={(v) => {
                  setEndLabel(v);
                  setResult(null);
                  setExplanation(null);
                }}
              />
            </div>

            {startMin !== null && endMin !== null && startMin < endMin && (
              <p className="mt-3 text-sm text-slate-500">
                Requested duration:{" "}
                <span className="font-medium text-slate-700">
                  {endMin - startMin} minutes
                </span>
              </p>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleCheck}
                disabled={inputValid === false}
                className="inline-flex items-center justify-center rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Check availability
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
              >
                Clear
              </button>
            </div>
            {inputValid === false && startLabel && endLabel && (
              <p className="mt-3 text-sm text-amber-600">
                Enter a valid range where start is before end.
              </p>
            )}
          </section>

          {result && (
            <>
              <section
                className={`mt-5 rounded-2xl border p-5 shadow-sm sm:p-6 ${
                  result.kind === "available"
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-red-200 bg-red-50"
                }`}
              >
                <div className="flex items-start gap-3">
                  {result.kind === "available" ? (
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
                  )}
                  <div>
                    <h3
                      className={`text-lg font-bold ${
                        result.kind === "available"
                          ? "text-emerald-700"
                          : "text-red-700"
                      }`}
                    >
                      {result.kind === "available"
                        ? "Available"
                        : "Unavailable"}
                    </h3>
                    {result.kind === "available" ? (
                      <p className="mt-1 text-sm text-emerald-700">
                        The room is free for your requested time. This is an
                        availability check only — no booking has been made.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1 text-sm text-red-700">
                        {result.reasons.map((r, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>

              {alternatives && (
                <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <h3 className="text-base font-semibold text-slate-900">
                    Other rooms free at this time
                  </h3>
                  {alternatives.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">
                      No other room is free for this time.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {alternatives.map((room) => (
                        <li
                          key={room.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {room.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {room.building} · {room.capacity} people
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(room.id);
                              setResult(null);
                              setExplanation(null);
                            }}
                            className="rounded-lg border border-teal-600 px-3 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
                          >
                            Select
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              <section className="mt-5 rounded-2xl border border-slate-300 border-dashed bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-2 text-slate-500">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Generated explanation — not a booking confirmation
                  </span>
                </div>

                {explanation && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mt-3 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700"
                  >
                    {explanation.explanation}
                    {explanation.usedFallback && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-600">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        The generated text could not be shown; this is the
                        standard fallback explanation.
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleExplain}
                  disabled={
                    explainLoading || startMin === null || endMin === null
                  }
                  className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {explainLoading ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600"
                      />
                      Explaining…
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Explain availability
                    </>
                  )}
                </button>
              </section>
            </>
          )}
        </>
      )}

      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 sm:p-6">
        <div className="flex items-center gap-2 text-slate-700">
          <Info className="h-4 w-4" />
          <span className="font-semibold">How it works</span>
        </div>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Times are checked as minutes after midnight (0–1440).</li>
          <li>Start must be after the current time and before end.</li>
          <li>Maximum duration is 120 minutes (exactly 120 is allowed).</li>
          <li>
            Touching bookings (e.g. ending and starting at the same minute) do
            not overlap.
          </li>
          <li>This page only checks availability — it does not book.</li>
          <li>
            Blocking a room for maintenance is done in the separate Admin view
            only.
          </li>
        </ul>
      </section>
    </>
  );
}

function AdminView({
  rooms,
  setRooms,
}: {
  rooms: Room[];
  setRooms: React.Dispatch<React.SetStateAction<Room[]>>;
}) {
  function handleToggle(id: string, next: boolean) {
    setRooms((prev) => withBlocked(prev, id, next));
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Admin (demo)</h2>
          <p className="mt-1 text-sm text-slate-500">
            Block or unblock rooms for maintenance. These switches affect the
            availability checks in the user view of this demo session.
          </p>
        </div>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        Demo only: this prototype has no backend or login. Real access control
        needs server-side authentication.
      </p>

      <ul className="mt-5 space-y-3">
        {rooms.map((room) => (
          <li
            key={room.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4"
          >
            <div>
              <p className="font-semibold text-slate-900">{room.name}</p>
              <p className="text-sm text-slate-500">{room.building}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span
                className={`text-xs font-semibold ${
                  room.blocked ? "text-red-600" : "text-emerald-600"
                }`}
              >
                {room.blocked ? "Blocked (maintenance)" : "Open"}
              </span>
              <Switch
                checked={room.blocked}
                label={`Block ${room.name}`}
                onToggle={(next) => handleToggle(room.id, next)}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Switch({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onToggle(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 ${
        checked ? "bg-red-500" : "bg-slate-300"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
          checked ? "translate-x-5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function InfoTile({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-3.5">
      <div className="flex items-center gap-1.5 text-slate-500">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p className="mt-1 text-base font-semibold text-slate-900">{value}</p>
      <p className="text-xs text-slate-400">{hint}</p>
    </div>
  );
}

function TimeField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <input
        id={id}
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm transition focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500"
      />
    </label>
  );
}
