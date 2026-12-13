from rest_framework import serializers
from .models import Task
from accounts.serializers import UserSerializer
class MeetingBriefSerializer(serializers.Serializer):
    id=serializers.IntegerField(); title=serializers.CharField()
class TaskSerializer(serializers.ModelSerializer):
    assignee=UserSerializer(read_only=True); meeting=MeetingBriefSerializer(read_only=True); assignee_id=serializers.IntegerField(write_only=True,required=False,allow_null=True)
    class Meta: model=Task; fields=("id","title","status","assignee","assignee_id","meeting","due_date","created_at"); read_only_fields=("id","meeting","created_at")
