# MeetBot backend

Django REST Framework API for meeting scheduling, availability, meeting responses, action items, dashboard statistics, and email notifications. Business rules live in the `meetings/services` package; serializers and viewsets expose the `/api/` contract in `../docs/API_CONTRACT.md`.

## Docker setup

```powershell
Copy-Item .env.example .env
docker compose up --build
docker compose exec web python manage.py createsuperuser
docker compose exec web python manage.py seed_demo
```

The API listens on `http://localhost:8000/api/`, Swagger UI on `/api/docs/`, schema on `/api/schema/`. The `web` container applies Django migrations and syncs the initial app tables before Gunicorn starts. The `worker` consumes Celery tasks.

## Local setup

Use Python 3.11 and PostgreSQL 16; start Redis 7 for asynchronous mail. Create and activate a virtual environment, install `requirements.txt`, copy `.env.example` to `.env`, and set `DATABASE_URL` and `REDIS_URL` for your local services. Run `python manage.py migrate --run-syncdb`, then in separate terminals run `python manage.py runserver` and `celery -A config worker -l info`. `CELERY_TASK_ALWAYS_EAGER=True` sends invites inline and skips ETA reminders when no worker is used.

Set `DATABASE_URL=sqlite:///db.sqlite3` for a lightweight local database when PostgreSQL is unavailable. PostgreSQL is required to exercise the concurrent booking lock test.

## Environment

See `.env.example`: `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `DATABASE_URL`, `REDIS_URL`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, SMTP `EMAIL_*` values, `DEFAULT_FROM_EMAIL`, and `CELERY_TASK_ALWAYS_EAGER`. Console email is the default. CORS includes `http://localhost:5173`.

## Demo logins

All seeded accounts use password `Demo@12345`:

- `manager@meetbot.dev` (MANAGER)
- `priya@meetbot.dev`, `rahul@meetbot.dev`, `amit@meetbot.dev`, `sneha@meetbot.dev` (EMPLOYEE)

## Tests

Run `pytest`. To run only pure slot-finder tests, use `pytest meetings/tests/test_slot_finder.py`. Generate and commit schema migrations with `python manage.py makemigrations`, then apply using `python manage.py migrate`. The custom user model is configured before initial migrations; the provided compose startup uses `--run-syncdb` to create tables for the initial unmigrated apps.

## Assumptions

- The demo command preserves existing user passwords only transiently: it resets all five demo accounts to `Demo@12345` on each run so the documented login remains repeatable.
- Meeting date ranges are elapsed windows capped at 30 days. Date/time inputs are timezone-aware ISO 8601; slot calculation normalizes to UTC.
- The response contract's stated personal task visibility is implemented as tasks assigned to the employee or attached to meetings they participate in.
- Action item name matching is limited to participant first names and email local parts; ambiguous matches stay unassigned and are then assigned to the organizer by the notes endpoint.
- SMTP configuration is optional for development; console output is used by default.
