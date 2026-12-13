from django.db.models import Q
from rest_framework import viewsets, permissions, filters
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied, NotFound
from .models import Task
from .serializers import TaskSerializer
class TaskViewSet(viewsets.ModelViewSet):
    serializer_class=TaskSerializer; permission_classes=[permissions.IsAuthenticated]; filter_backends=[filters.SearchFilter]; search_fields=["title"]
    http_method_names=["get","patch","head","options"]
    def get_queryset(self):
        u=self.request.user; qs=Task.objects.select_related("assignee","meeting","meeting__organizer").order_by("-created_at","id")
        if u.role!="MANAGER": qs=qs.filter(Q(assignee=u)|Q(meeting__participants__user=u)).distinct()
        if self.request.query_params.get("status"): qs=qs.filter(status=self.request.query_params["status"])
        if self.request.query_params.get("assignee"): qs=qs.filter(assignee_id=self.request.query_params["assignee"])
        if self.request.query_params.get("meeting"): qs=qs.filter(meeting_id=self.request.query_params["meeting"])
        return qs
    def partial_update(self,request,*args,**kwargs):
        task=Task.objects.select_related("meeting","assignee").filter(pk=kwargs.get("pk")).first()
        if not task: raise NotFound()
        u=request.user; organizer=bool(task.meeting_id and task.meeting.organizer_id==u.id); manager=u.role=="MANAGER"; assignee=task.assignee_id==u.id
        if not (manager or organizer or assignee): raise PermissionDenied()
        data=request.data.copy()
        if assignee and not(manager or organizer) and set(data.keys())!={"status"}: raise PermissionDenied("Assignees may only change status.")
        if "assignee_id" in data: task.assignee_id=data.pop("assignee_id")
        s=TaskSerializer(task,data=data,partial=True); s.is_valid(raise_exception=True); s.save(); return Response(s.data)
