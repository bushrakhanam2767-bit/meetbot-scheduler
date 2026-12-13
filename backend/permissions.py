from rest_framework.permissions import BasePermission
class IsTaskEditor(BasePermission):
    def has_object_permission(self, request, view, obj):
        u=request.user
        return u.role=="MANAGER" or (obj.meeting and obj.meeting.organizer_id==u.id) or obj.assignee_id==u.id
