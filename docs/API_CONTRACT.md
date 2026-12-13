# API CONTRACT (single source of truth)

Base: `/api`   Auth: `Authorization: Bearer <access_token>`
- `POST /auth/register/`, `POST /auth/login/`, `POST /auth/refresh/`, `GET /auth/me/`
- `GET /users/`
- `GET, POST /availability/`; `DELETE /availability/{id}/` (fields: `day_of_week` 0-6, `start_time`, `end_time`)
- `GET, POST /meetings/`; `GET, PATCH, DELETE /meetings/{id}/`
- `POST /meetings/suggest-slots/` body `{participant_ids, duration_minutes, range_start, range_end}` returns `[{start, end}]`
- `POST /meetings/{id}/schedule/` body `{start}` (409 on clash)
- `POST /meetings/{id}/respond/` body `{response: "ACCEPTED" | "DECLINED"}`
- `POST /meetings/{id}/notes/` body `{notes}` returns created tasks
- `GET /tasks/`; `PATCH /tasks/{id}/`
- `GET /dashboard/stats/` returns `{upcoming_meetings, pending_tasks, accept_rate, meetings_per_day: [{date, count}], task_status: {TODO, IN_PROGRESS, DONE}}`

Lists are paginated: `{count, next, previous, results}`. All datetimes are ISO 8601 UTC.
Models: User(role, timezone), Availability, Meeting(status DRAFT/SCHEDULED/COMPLETED/CANCELLED), Participant(response), Task.

## CONTRACT DETAILS

Trailing slashes are required. JSON keys are snake_case. IDs are integers. Datetimes look like `2027-01-04T09:00:00Z`.

User = `{id, email, first_name, last_name, role, timezone}`
Availability = `{id, day_of_week, start_time, end_time}`
Participant = `{user: User, response: "PENDING"|"ACCEPTED"|"DECLINED"}`
Meeting = `{id, title, duration_minutes, organizer: User, participants: [Participant], range_start, range_end, start, end, status, notes, created_at}` (`start` and `end` null while DRAFT)
Task = `{id, title, status, assignee: User|null, meeting: {id, title}|null, due_date: "YYYY-MM-DD"|null, created_at}`

Requests and responses:
- register `{email, password, first_name, last_name, role, timezone}` -> 201 User
- login `{email, password}` -> `{access, refresh}`
- refresh `{refresh}` -> `{access}`
- me -> User
- availability POST `{day_of_week, start_time, end_time}` -> 201 Availability
- meetings POST `{title, duration_minutes, participant_ids, range_start, range_end}` -> 201 Meeting
- meetings PATCH `{title?, status?}`
- suggest-slots plain array `[{start, end}]`, not paginated
- schedule, respond -> 200 Meeting
- notes `{notes}` -> 201 plain array `[Task]`, not paginated
- tasks PATCH `{status?, title?, assignee_id?, due_date?}` -> 200 Task
- errors `{detail: string}` or DRF field errors
- clash 409 `{detail, code: "clash", conflicts: [{user_id, start, end}]}`

Query params:
- all lists: `page`, `page_size` (default 20, max 100), stable default ordering
- `/users/`: `search` (name, email)
- `/meetings/`: `search` (title), `status`, `start_after`, `start_before`, `ordering` (start, created_at)
- `/tasks/`: `search` (title), `status`, `assignee`, `meeting`

Availability rules: day_of_week 0=Monday ... 6=Sunday. start_time and end_time are `HH:MM` wall-clock times in the user's own timezone (not UTC); return them as `HH:MM`. Require end_time > start_time and reject overlapping windows on the same day. Users only see and delete their own.

## MODELS

- User: custom AbstractUser, email is unique and is the login field, no username. role MANAGER|EMPLOYEE (default EMPLOYEE). timezone is a validated IANA name (default `Asia/Kolkata`). Set AUTH_USER_MODEL before first migration.
- Availability: user FK, day_of_week, start_time, end_time.
- Meeting: title, duration_minutes (15-480), organizer FK, range_start, range_end, start (null), end (null), status (default DRAFT), notes (blank), reminder_sent_at (null), timestamps. Index (status, start).
- Participant: meeting FK, user FK, response (default PENDING), unique (meeting, user).
- Task: title, status TODO|IN_PROGRESS|DONE, assignee FK (null), meeting FK (null, SET_NULL), due_date (null), created_at.
The organizer is always stored as a Participant with response ACCEPTED, even if not in participant_ids. range_end must be after range_start, and the range may not exceed 30 days.

## Permissions

Everything except register, login and refresh requires authentication. Meetings are visible only to organizer and participants (others get 404). Any user can create. Only the organizer can PATCH, DELETE, schedule, or add notes. Only a non-organizer participant can respond. Managers see and edit all tasks; employees see tasks assigned to them or belonging to their meetings. Assignees may change status only; meeting organizers may change all task fields.

Status transitions: DRAFT -> SCHEDULED only through `/schedule/`. PATCH may set CANCELLED (from DRAFT or SCHEDULED) or COMPLETED (from SCHEDULED); reject anything else with 400.

## Slot finding

Availability expands weekly windows in each user's IANA timezone, clips to the requested range, intersects participants' free time and subtracts scheduled meetings where a participant is pending or accepted. Suggestions include the requester. Intervals are half-open and UTC; slots align to 15 minutes, never overlap, and return earliest first (limit 5).

## Clash protection

Scheduling locks the meeting, then locks non-declined participant users in ID order, checks overlapping scheduled meetings and returns 409 on conflict. Declined meetings do not block. Accepting a declined participant checks the same clash rule.

## Email and action items

Invites and reminders use Celery; reminders are queued for 15 minutes before start. Tasks created from meeting notes use the configured `ACTION_ITEM_EXTRACTOR`; unmatched assignees default to the organizer. Notes complete the meeting and duplicate titles for the same meeting are skipped.

## Dashboard

Dashboard stats are personal to the logged-in user. Upcoming meetings are scheduled and end in the future. Pending tasks are assigned and not done. Accept rate uses accepted/(accepted+declined) for meetings the user did not organize. Meeting counts cover UTC today-6 through today+7 inclusive. Task status counts assigned tasks.
