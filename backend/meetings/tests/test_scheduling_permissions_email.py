from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier

import pytest
from django.core import mail
from django.db import close_old_connections, connection
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from meetings.models import Meeting, Participant
from meetings.services.scheduling import ClashError, schedule
from meetings.tasks import send_meeting_reminder


def make_user(email, role="EMPLOYEE"):
    return User.objects.create_user(email=email, password="Demo@12345", first_name=email.split("@")[0], role=role)


def make_meeting(organizer, attendee, *, status="DRAFT", start=None, duration=60):
    start = start or timezone.now() + timedelta(days=1)
    meeting = Meeting.objects.create(title="Test meeting", duration_minutes=duration, organizer=organizer,
        range_start=start - timedelta(days=1), range_end=start + timedelta(days=1), status=status,
        start=start if status == "SCHEDULED" else None,
        end=start + timedelta(minutes=duration) if status == "SCHEDULED" else None)
    Participant.objects.create(meeting=meeting, user=organizer, response="ACCEPTED")
    if attendee != organizer:
        Participant.objects.create(meeting=meeting, user=attendee, response="PENDING")
    return meeting


@pytest.mark.django_db(transaction=True)
def test_overlapping_booking_is_rejected_and_back_to_back_succeeds():
    organizer = make_user("organizer@example.test")
    attendee = make_user("attendee@example.test")
    start = timezone.now() + timedelta(days=2)
    first = make_meeting(organizer, attendee, start=start)
    schedule(first.id, start)
    conflicting = make_meeting(organizer, attendee, start=start)
    with pytest.raises(ClashError):
        schedule(conflicting.id, start)
    adjacent = make_meeting(organizer, attendee, start=start + timedelta(hours=1))
    assert schedule(adjacent.id, start + timedelta(hours=1)).status == "SCHEDULED"


@pytest.mark.django_db
def test_meeting_visibility_and_organizer_only_edits():
    organizer = make_user("owner@example.test")
    attendee = make_user("guest@example.test")
    outsider = make_user("outside@example.test")
    meeting = make_meeting(organizer, attendee)
    client = APIClient()
    client.force_authenticate(outsider)
    assert client.get(f"/api/meetings/{meeting.id}/").status_code == 404
    client.force_authenticate(attendee)
    assert client.get(f"/api/meetings/{meeting.id}/").status_code == 200
    assert client.patch(f"/api/meetings/{meeting.id}/", {"title": "Unauthorized"}, format="json").status_code == 400
    client.force_authenticate(organizer)
    response = client.patch(f"/api/meetings/{meeting.id}/", {"title": "Updated"}, format="json")
    assert response.status_code == 200 and response.data["title"] == "Updated"


@pytest.mark.django_db(transaction=True)
@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend", CELERY_TASK_ALWAYS_EAGER=True)
def test_reminder_skips_cancelled_meeting_and_is_idempotent():
    mail.outbox = []
    organizer = make_user("reminder@example.test")
    cancelled = make_meeting(organizer, organizer, status="CANCELLED")
    send_meeting_reminder.apply(args=[cancelled.id, timezone.now().isoformat()])
    assert not mail.outbox
    start = timezone.now() + timedelta(days=1)
    scheduled = make_meeting(organizer, organizer, status="SCHEDULED", start=start)
    start_iso = scheduled.start.isoformat()
    send_meeting_reminder.apply(args=[scheduled.id, start_iso])
    assert len(mail.outbox) == 1
    assert scheduled.__class__.objects.get(pk=scheduled.pk).reminder_sent_at is not None
    send_meeting_reminder.apply(args=[scheduled.id, start_iso])
    assert len(mail.outbox) == 1


@pytest.mark.django_db(transaction=True)
@pytest.mark.skipif(connection.vendor != "postgresql", reason="Concurrent row-lock test requires PostgreSQL")
@override_settings(CELERY_TASK_ALWAYS_EAGER=True, EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
def test_concurrent_bookings_for_same_person_have_one_winner():
    organizer = make_user("race-owner@example.test")
    attendee = make_user("race-attendee@example.test")
    start = timezone.now() + timedelta(days=2)
    meetings = [make_meeting(organizer, attendee, start=start) for _ in range(2)]
    barrier = Barrier(2)
    def attempt(meeting_id):
        close_old_connections()
        barrier.wait(timeout=10)
        try:
            schedule(meeting_id, start)
            return "scheduled"
        except ClashError:
            return "clash"
        finally:
            close_old_connections()
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(attempt, [m.id for m in meetings]))
    assert sorted(results) == ["clash", "scheduled"]
