from datetime import datetime, timedelta
from smtplib import SMTPException
from socket import timeout as SocketTimeout
from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone

def _load(meeting_id,start_iso):
    from .models import Meeting
    try: meeting=Meeting.objects.select_related("organizer").prefetch_related("participants__user").get(pk=meeting_id)
    except Meeting.DoesNotExist: return None
    start=datetime.fromisoformat(start_iso.replace("Z","+00:00"))
    return meeting if meeting.status=="SCHEDULED" and meeting.start==start else None

def _message(meeting,user,reminder=False):
    from zoneinfo import ZoneInfo
    local=timezone.localtime(meeting.start,ZoneInfo(user.timezone)).strftime("%Y-%m-%d %H:%M %Z")
    verb="Reminder" if reminder else "Invitation"
    return f"{verb}: {meeting.title}\nWhen: {local}\nOrganizer: {meeting.organizer.get_full_name() or meeting.organizer.email}"

@shared_task(bind=True,autoretry_for=(SMTPException,ConnectionError,TimeoutError),retry_backoff=True,retry_jitter=True,max_retries=5)
def send_invite_emails(self,meeting_id,start_iso):
    meeting=_load(meeting_id,start_iso)
    if not meeting: return
    for part in meeting.participants.exclude(response="DECLINED").select_related("user"):
        send_mail(f"MeetBot invitation: {meeting.title}",_message(meeting,part.user),settings.DEFAULT_FROM_EMAIL,[part.user.email])

@shared_task(bind=True,autoretry_for=(SMTPException,ConnectionError,TimeoutError),retry_backoff=True,retry_jitter=True,max_retries=5)
def send_meeting_reminder(self,meeting_id,start_iso):
    meeting=_load(meeting_id,start_iso)
    if not meeting: return
    claimed=type(meeting).objects.filter(pk=meeting_id,reminder_sent_at__isnull=True,status="SCHEDULED",start=meeting.start).update(reminder_sent_at=timezone.now())
    if not claimed: return
    try:
        for part in meeting.participants.exclude(response="DECLINED").select_related("user"):
            send_mail(f"MeetBot reminder: {meeting.title}",_message(meeting,part.user,True),settings.DEFAULT_FROM_EMAIL,[part.user.email])
    except Exception:
        type(meeting).objects.filter(pk=meeting_id,start=meeting.start).update(reminder_sent_at=None)
        raise

