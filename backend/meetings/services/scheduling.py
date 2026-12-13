from datetime import timedelta
from django.db import transaction
from django.utils import timezone
from meetings.models import Meeting

class ClashError(Exception):
    def __init__(self, conflicts): self.conflicts=conflicts; super().__init__("One or more participants have a scheduling conflict.")

@transaction.atomic
def schedule(meeting_id, start):
    meeting=Meeting.objects.select_for_update().get(pk=meeting_id)
    if meeting.status!="DRAFT": raise ValueError("Only draft meetings can be scheduled.")
    if start <= timezone.now(): raise ValueError("Meeting start must be in the future.")
    end=start+timedelta(minutes=meeting.duration_minutes)
    participant_ids=list(meeting.participants.exclude(response="DECLINED").order_by("user_id").values_list("user_id",flat=True))
    from django.contrib.auth import get_user_model
    list(get_user_model().objects.select_for_update().filter(id__in=participant_ids).order_by("id").values_list("id",flat=True))
    overlaps=Meeting.objects.filter(status="SCHEDULED",participants__user_id__in=participant_ids,participants__response__in=["PENDING","ACCEPTED"],start__lt=end,end__gt=start).exclude(pk=meeting.pk).distinct().prefetch_related("participants")
    conflicts=[]
    for other in overlaps:
        for part in other.participants.filter(user_id__in=participant_ids).exclude(response="DECLINED"):
            item={"user_id":part.user_id,"start":other.start,"end":other.end}
            if item not in conflicts: conflicts.append(item)
    if conflicts: raise ClashError(conflicts)
    meeting.start=start; meeting.end=end; meeting.status="SCHEDULED"; meeting.save(update_fields=["start","end","status","updated_at"])
    from meetings.tasks import send_invite_emails, send_meeting_reminder
    transaction.on_commit(lambda: send_invite_emails.delay(meeting.id,start.isoformat()))
    from django.conf import settings
    if not settings.CELERY_TASK_ALWAYS_EAGER:
        eta=start-timedelta(minutes=15)
        transaction.on_commit(lambda: send_meeting_reminder.apply_async(args=[meeting.id,start.isoformat()],eta=max(eta,timezone.now())))
    else:
        import logging
        logging.getLogger(__name__).info("Skipping ETA reminder for meeting %s because CELERY_TASK_ALWAYS_EAGER is enabled",meeting.id)
    return meeting

def ensure_response_no_clash(meeting, user):
    if not meeting.start: return
    from django.contrib.auth import get_user_model
    list(get_user_model().objects.select_for_update().filter(pk=user.pk).order_by("id").values_list("id",flat=True))
    qs=Meeting.objects.filter(status="SCHEDULED",participants__user=user,participants__response__in=["PENDING","ACCEPTED"],start__lt=meeting.end,end__gt=meeting.start).exclude(pk=meeting.pk)
    if qs.exists():
        other=qs.first(); raise ClashError([{"user_id":user.id,"start":other.start,"end":other.end}])
