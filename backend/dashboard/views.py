from datetime import timedelta
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from meetings.models import Meeting
from tasks.models import Task
from meetings.models import Participant
class DashboardStatsView(APIView):
    def get(self,request):
        u=request.user; now=timezone.now()
        upcoming=Meeting.objects.filter(status="SCHEDULED",end__gt=now,participants__user=u).exclude(participants__user=u,participants__response="DECLINED").distinct().count()
        pending=Task.objects.filter(assignee=u).exclude(status="DONE").count()
        responses=Participant.objects.filter(user=u).exclude(meeting__organizer=u).values("response").annotate(n=Count("id")); counts={x["response"]:x["n"] for x in responses}; total=counts.get("ACCEPTED",0)+counts.get("DECLINED",0); rate=round(counts.get("ACCEPTED",0)*100/total,1) if total else 0.0
        today=now.date(); lo=today-timedelta(days=6); hi=today+timedelta(days=7)
        daily=Meeting.objects.filter(status__in=["SCHEDULED","COMPLETED"],start__date__gte=lo,start__date__lte=hi,participants__user=u).exclude(participants__user=u,participants__response="DECLINED").values("start__date").annotate(n=Count("id",distinct=True)); by_date={x["start__date"]:x["n"] for x in daily}
        series=[{"date":(lo+timedelta(days=i)).isoformat(),"count":by_date.get(lo+timedelta(days=i),0)} for i in range(14)]
        task_status={x["status"]:x["n"] for x in Task.objects.filter(assignee=u).values("status").annotate(n=Count("id"))}
        return Response({"upcoming_meetings":upcoming,"pending_tasks":pending,"accept_rate":rate,"meetings_per_day":series,"task_status":{k:task_status.get(k,0) for k in ("TODO","IN_PROGRESS","DONE")}})
