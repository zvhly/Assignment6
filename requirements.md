Task #02. Specify the common contract

Goal. Define one set of requirements, inputs, outputs and test cases that both
solutions (code-based and low-code) must satisfy, before implementing the
low-code version.

User story. As a student, I want to check whether one of four fictional campus
rooms is free for a start time and duration, so I know whether I could book it.
The tool only checks availability; it never creates or changes bookings. Blocking
a room (e.g. for maintenance) is an admin-only action in a separate demo view and
is not possible from the user view.

Shared acceptance criteria

| ID  | Criterion |
|-----|-----------|
| AC1 | The start time must be in the future (strictly later than the current time). |
| AC2 | The duration must be greater than zero and at most 120 minutes. |
| AC3 | Overlapping bookings are unavailable; touching at an endpoint is not an overlap. |
| AC4 | A blocked room is unavailable. |
| AC5 | A clear decision is displayed without changing existing bookings. |
| AC6 | Invalid input receives understandable feedback. |

Inputs
- Start time (HH:MM).
- Duration in minutes. In the existing project the user enters start and end
  time, so duration = end - start.
- Blocked flag (room blocked: yes/no).
- Fictional rooms and bookings:
  - r201 Library Study Room 201, Central Library, 8 seats, one booking 10:00-11:00.
  - r202 Library Study Room 202, Central Library, 4 seats, one booking 13:00-14:00.
  - r105 Computer Lab 105, Engineering Block, 20 seats, no bookings.
  - r310 Seminar Room 310, Main Building, 30 seats, no bookings, blocked (maintenance).
- Current time (fixed): 09:00.

Outputs
- Availability decision: Available or Unavailable for the selected room.
- Reasons: a list of human-readable messages explaining why the room is
  unavailable (empty when available).
- When the selected room is unavailable: a list of other rooms that are free at
  the requested time ("Other rooms free at this time"), or a clear message when
  none is free.
- Visible message in the interface.
- Admin (demo) view (toggle or #admin): lists all rooms with block/unblock
  switches, showing the notice "Demo only: this prototype has no backend or
  login. Real access control needs server-side authentication." The user view
  contains no blocking control.

Note. The lecture slide describes the output as "availability boolean, reason
code and visible message". The existing project returns a decision (kind) and
text reasons instead of numeric reason codes, and takes start/end instead of
start/duration. The booking rules were not changed to favor either approach;
the low-code version uses the same mapping and the same fixtures.

Common test inputs (prepared before implementation)

| ID | Input                                   | Expected result                  |
|----|-----------------------------------------|----------------------------------|
| T1 | 12:00-13:00, room not blocked           | Available                        |
| T2 | 10:30-11:30 (overlaps 10:00-11:00)      | Unavailable (overlap)            |
| T3 | 12:00-13:00, room blocked               | Unavailable (blocked)            |
| T4 | 12:00-12:00 (duration 0)                | Unavailable (validation error)   |
| T5 | 12:00-14:01 (duration 121 minutes)      | Unavailable (validation error)   |
| T6 | 08:20-09:20 (starts before 09:00)       | Unavailable (validation error)   |
| T7 | 11:00-12:00 (adjacent to the booking)   | Available                        |
| T8 | after running all checks                | Booking data unchanged           |

Multi-room additions

| ID  | Input                                          | Expected result                          |
|-----|------------------------------------------------|------------------------------------------|
| M1  | 10:30-11:30 in r201                             | Unavailable (overlaps 10:00-11:00)       |
| M2  | 10:30-11:30 in r202                             | Available (bookings are independent)     |
| M3  | 12:00-13:00 in r310 (blocked)                   | Unavailable (blocked)                    |
| M4  | findAlternatives for r201 at 10:30-11:30        | r202 and r105, not r310                  |
| M5  | block r105                                      | r105 blocked; r201/r202/r310 unchanged; no mutation |
| M6  | user view                                       | No block/unblock control anywhere        |

Conclusion. The contract, acceptance criteria and test cases are fixed in one
document and will be used unchanged for both the code-based and the low-code
implementation.