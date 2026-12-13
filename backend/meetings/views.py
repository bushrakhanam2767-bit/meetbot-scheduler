from datetime import datetime
from django.utils import timezone
from django.db import transaction
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from accounts.models import User
from availability.models import Availability
from tasks.models import Task
from .models import Meeting, Participant
from .serializers import MeetingSerializer
from .services.slot_finder import Interval, find_common_slots
from .services.scheduling import schedule, ClashError, ensure_response_no_clash

class MeetingViewSet(viewsets.ModelViewSet):
    serializer_class=MeetingSerializer
    permission_classes=[permissions.IsAuthenticated]
    filter_backends=[DjangoFilterBackend,filters.SearchFilter,filters.OrderingFilter]
    filterset_fields=["status"]; search_fields=["title"]; ordering_fields=["start","created_at"]; ordering=["-created_at","id"]
    http_method_names=["get","post","patch","delete","head","options"]
    def get_queryset(self):
        qs=Meeting.objects.filter(participants__user=self.request.user).select_related("organizer").prefetch_related("participants__user").distinct()
        if self.request.query_params.get("start_after"): qs=qs.filter(start__gte=self.request.query_params["start_after"])
        if self.request.query_params.get("start_before"): qs=qs.filter(start__lte=self.request.query_params["start_before"])
        ordering=self.request.query_params.get("ordering")
        return qs.order_by(ordering if ordering in ("start","-start","created_at","-created_at") else "-created_at","id")
    def perform_update(self,serializer):
        if serializer.instance.organizer_id!=self.request.user.id: raise ValidationError({"detail":"Only the organizer can update this meeting."})
        serializer.save()
    def perform_destroy(self,instance):
        if instance.organizer_id!=self.request.user.id: raise ValidationError({"detail":"Only the organizer can delete this meeting."})
        instance.delete()
    def create(self,request,*args,**kwargs):
        resp=super().create(request,*args,**kwargs); resp.data=MeetingSerializer(self.get_queryset().get(pk=resp.data["id"]),context={"request":request}).data; return resp
    @action(detail=False,methods=["post"],url_path="suggest-slots")
    def suggest_slots(self,request):
        ids=request.data.get("participant_ids",[]); duration=request.data.get("duration_minutes"); a=request.data.get("range_start"); b=request.data.get("range_end")
        try: start=datetime.fromisoformat(a.replace("Z","+00:00")); end=datetime.fromisoformat(b.replace("Z","+00:00")); duration=int(duration)
        except (ValueError,AttributeError,TypeError): raise ValidationError({"detail":"Provide valid range_start, range_end, and duration_minutes."})
        if start.tzinfo is None or end.tzinfo is None or not 15<=duration<=480 or end<=start or (end-start).total_seconds()>30*86400: raise ValidationError({"detail":"Invalid meeting range or duration."})
        users=list(User.objects.filter(pk__in=set(ids)|{request.user.id}).order_by("id")); people=[]
        for user in users:
            wins=list(Availability.objects.filter(user=user).values_list("day_of_week","start_time","end_time")); people.append((wins,user.timezone))
        qs=Meeting.objects.filter(status="SCHEDULED",participants__user_id__in=[u.id for u in users],participants__response__in=["PENDING","ACCEPTED"],start__lt=end,end__gt=start).distinct()
        busy=[Interval(x.start,x.end) for x in qs if x.start and x.end]
        slots=find_common_slots(people,busy,duration,start,end,timezone.now(),5)
        return Response([{"start":x.start.isoformat().replace("+00:00","Z"),"end":x.end.isoformat().replace("+00:00","Z")} for x in slots])
    @action(detail=True,methods=["post"])
    def schedule(self,request,pk=None):
        meeting=self.get_object()
        if meeting.organizer_id!=request.user.id: raise ValidationError({"detail":"Only the organizer can schedule this meeting."})
        try: start=datetime.fromisoformat(request.data.get("start","").replace("Z","+00:00"))
        except (ValueError,AttributeError): raise ValidationError({"start":"A valid ISO datetime is required."})
        if start.tzinfo is None: raise ValidationError({"start":"Datetime must include timezone."})
        try: meeting=schedule(meeting.id,start)
        except ClashError as exc:
            return Response({"detail":str(exc),"code":"clash","conflicts":[{"user_id":x["user_id"],"start":x["start"].isoformat().replace("+00:00","Z"),"end":x["end"].isoformat().replace("+00:00","Z")} for x in exc.conflicts]},status=409)
        except ValueError as exc: raise ValidationError({"detail":str(exc)})
        return Response(MeetingSerializer(meeting,context={"request":request}).data)
    @action(detail=True,methods=["post"])
    def respond(self,request,pk=None):
        meeting=self.get_object(); value=request.data.get("response")
        if meeting.status!="SCHEDULED": raise ValidationError({"detail":"Only scheduled meetings can be answered."})
        if meeting.organizer_id==request.user.id: raise ValidationError({"detail":"Organizer cannot respond."})
        if value not in ("ACCEPTED","DECLINED"): raise ValidationError({"response":"Must be ACCEPTED or DECLINED."})
        p=Participant.objects.filter(meeting=meeting,user=request.user).first()
        if not p: raise ValidationError({"detail":"Only participants can respond."})
        if value=="ACCEPTED":
            try:
                with transaction.atomic():
                    ensure_response_no_clash(meeting,request.user)
                    p.response=value; p.save(update_fields=["response"])
            except ClashError as exc:
                return Response({"detail":str(exc),"code":"clash","conflicts":[{"user_id":x["user_id"],"start":x["start"].isoformat().replace("+00:00","Z"),"end":x["end"].isoformat().replace("+00:00","Z")} for x in exc.conflicts]},status=409)
        else: p.response=value; p.save(update_fields=["response"])
        return Response(MeetingSerializer(meeting,context={"request":request}).data)
    @action(detail=True,methods=["post"])
    def notes(self,request,pk=None):
        meeting=self.get_object()
        if meeting.organizer_id!=request.user.id: raise ValidationError({"detail":"Only the organizer can add notes."})
        if meeting.status not in ("SCHEDULED","COMPLETED"): raise ValidationError({"detail":"Notes require a scheduled or completed meeting."})
        notes=request.data.get("notes")
        if not isinstance(notes,str): raise ValidationError({"notes":"This field is required."})
        from django.conf import settings
        from django.utils.module_loading import import_string
        from zoneinfo import ZoneInfo
        cls=import_string(settings.ACTION_ITEM_EXTRACTOR); extractor=cls()
        local_day=timezone.localtime(meeting.start,ZoneInfo(meeting.organizer.timezone)).date()
        people=[{"user":{"id":p.user_id,"first_name":p.user.first_name,"email":p.user.email}} for p in meeting.participants.select_related("user")]
        extracted=extractor.extract(notes,people,local_day); created=[]
        with transaction.atomic():
            meeting.notes=notes; meeting.status="COMPLETED" if meeting.end and meeting.end <= timezone.now() else "SCHEDULED"; meeting.save(update_fields=["notes","status","updated_at"])
            for title,assignee,due in extracted:
                if Task.objects.filter(meeting=meeting,title=title).exists(): continue
                created.append(Task.objects.create(title=title,assignee_id=assignee or meeting.organizer_id,meeting=meeting,due_date=due))
        from tasks.serializers import TaskSerializer
        return Response(TaskSerializer(created,many=True).data,status=201)
