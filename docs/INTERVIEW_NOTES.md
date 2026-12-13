# MeetBot Backend Interview Notes

This document describes the backend code as it is written. Test results are listed separately below; unverified behavior is marked **Not tested**.

## Slot finder

Main code: `backend/meetings/services/slot_finder.py` (`expand_weekly`, `merge`, `intersect`, `subtract`, `generate_slots`, `find_common_slots`). API entry point: `MeetingViewSet.suggest_slots` in `backend/meetings/views.py`.

1. The API receives participant IDs, a duration, and a timezone-aware start and end range. It adds the logged-in user to the participant set.
2. For each user, it loads weekly availability and the user's IANA timezone. `expand_weekly` turns local weekly windows into UTC intervals and clips them to the requested range.
3. `merge` joins overlapping or touching intervals. `intersect` keeps only time free for every user. The view gathers overlapping scheduled meetings where a participant is pending or accepted, and `subtract` removes those busy intervals.
4. `generate_slots` returns up to five future slots, with a start aligned to a 15-minute boundary and enough room for the meeting duration. The response contains UTC ISO date-times.

The implementation advances each returned slot by the meeting duration. It does not search every 15 minutes after the first slot. The API view also accepts participant IDs from the request and relies on the helper to include the requester; the helper returns no slots when any participant has no availability windows.

**Tests:** `backend/meetings/tests/test_slot_finder.py` tests common and empty availability, overlap, busy-time subtraction, back-to-back time, time zones, slot limit, duration, and past-time handling.

## Clash protection and scheduling

Main code: `backend/meetings/services/scheduling.py` (`schedule`, `ensure_response_no_clash`). API actions: `MeetingViewSet.schedule` and `MeetingViewSet.respond` in `backend/meetings/views.py`.

`schedule` runs inside a database transaction. It locks the meeting row, requires a draft meeting and a future start, calculates the end from the duration, then locks non-declined participant user rows in ID order. It looks for other scheduled meetings that overlap the proposed interval and where those users are pending or accepted participants. Intervals that only touch at an endpoint do not overlap. A clash raises `ClashError`; the API returns HTTP 409 with the conflicting users and times. Otherwise it saves the start, end, and scheduled status.

Only the organizer may use the schedule action. The endpoint checks that the submitted start is timezone-aware and in the future through the service. It does not verify that the submitted time is one of the slot suggestions or is inside the meeting's original requested range. When a participant accepts a scheduled meeting, `ensure_response_no_clash` checks that participant for a clash before saving the acceptance.

After a successful schedule, `transaction.on_commit` queues invite emails. If Celery eager mode is off, it also queues a reminder for 15 minutes before the start (or as soon as possible if that time has passed).

**Tests:** `backend/meetings/tests/test_scheduling_permissions_email.py` tests overlap rejection, back-to-back scheduling, meeting visibility, organizer-only edits, and reminder behavior. The concurrent-booking test runs only when the database is PostgreSQL; it is skipped for SQLite because SQLite does not provide the row locks used by the implementation.

## JWT authentication

Main code: `backend/accounts/models.py` (`User`, `UserManager`), `backend/accounts/serializers.py` (`LoginSerializer`), `backend/accounts/views.py` (`LoginView`, `MeView`, `RegisterView`), and `backend/config/settings.py` (`SIMPLE_JWT`, REST framework authentication settings). URL wiring is in `backend/config/urls.py`.

`User` extends Django's `AbstractUser`, removes the username field, and uses unique email as `USERNAME_FIELD`. `LoginSerializer` authenticates the email and password. If valid, it creates a Simple JWT refresh token and returns both its access token and refresh token. The configured access-token lifetime is 30 minutes and the refresh-token lifetime is 7 days. The global REST framework authentication class is `JWTAuthentication`, and the default permission is `IsAuthenticated`. Registration and login explicitly allow unauthenticated requests; `/api/auth/me/` returns the authenticated user. `/api/auth/refresh/` is wired to Simple JWT's `TokenRefreshView`.

**Tests:** No dedicated JWT login, expiry, or refresh tests were found in `backend/meetings/tests/`. **Not tested by this test suite:** token expiry and refresh behavior. (The test run result below may confirm other API tests, but does not by itself test token expiry.)

## Celery reminders

Main code: `backend/meetings/tasks.py` (`send_meeting_reminder`, `_load`, `_message`) and `backend/meetings/services/scheduling.py` (`schedule`). Celery configuration is in `backend/config/settings.py`.

`send_meeting_reminder` is a Celery shared task. `_load` re-reads the meeting and proceeds only if it is still scheduled and its current start matches the start passed to the task. Before sending email, the task updates `reminder_sent_at` only when it is still empty, which prevents duplicate sends when the same task runs more than once. It skips cancelled, changed, or missing meetings. Mail errors reset the marker and are re-raised; configured connection and SMTP exceptions are retried with backoff and jitter, up to five retries. Reminder text uses the recipient's timezone.

Scheduling sets the reminder ETA to 15 minutes before the meeting. If `CELERY_TASK_ALWAYS_EAGER` is enabled, scheduling logs that it is skipping the ETA reminder instead. The reminder task itself can still be invoked directly in eager mode.

**Tests:** The reminder test uses Celery eager execution and Django's in-memory email backend. It checks a cancelled meeting is skipped and a repeated reminder sends only once. **Not tested by that test:** a real Redis broker, a running Celery worker, actual SMTP delivery, or waiting for a real ETA.

## Action-item extraction

Main code: `backend/meetings/services/action_items.py` (`RuleBasedExtractor.extract`) and `MeetingViewSet.notes` in `backend/meetings/views.py`. The configured extractor path is `ACTION_ITEM_EXTRACTOR` in `backend/config/settings.py`.

`RuleBasedExtractor` is a local rule-based parser, not an AI model. It splits notes into lines or sentence-like pieces, removes leading bullets or numbering, and recognizes these patterns:

- `TODO: task text`
- `Action: Person - task text`
- `@name task text`
- `Name will task text`, `Name should task text`, or `Name needs to task text`

Names are matched case-insensitively against participant first names and email names before `@`. An assignment is selected only when that key matches one participant. A trailing `by YYYY-MM-DD`, `by tomorrow`, or `by weekday` is parsed into a due date relative to the meeting date in the organizer's timezone. Unrecognized lines do not produce tasks.

The notes endpoint is organizer-only and accepts notes for scheduled or completed meetings. It saves the notes, marks the meeting completed, skips duplicate task titles for that meeting, and assigns tasks with no unique match to the organizer. It returns the tasks it created.

**Tests:** `backend/meetings/tests/test_action_items.py` tests recognized formats, a date, and ambiguous-name handling. The reminder/meeting test file does not test the notes endpoint's permissions, status change, or duplicate-task behavior. **Not tested by those extractor tests:** the full notes API flow.

## Test run record

**Current run:** `backend/.venv/Scripts/python.exe -m pytest` — **12 passed, 1 skipped**. The skipped test is the concurrent-booking test, which requires PostgreSQL row locks; the current local database is SQLite. Django also warned that the configured `staticfiles/` directory does not exist; this warning did not fail the tests.

**Server:** Started with `backend/.venv/Scripts/python.exe manage.py runserver 127.0.0.1:8000`. Verified port 8000 is listening, `/api/schema/` returns HTTP 200, and demo login returns access and refresh tokens.
