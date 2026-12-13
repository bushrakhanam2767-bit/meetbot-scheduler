from django.conf import settings
from django.db import models
class Task(models.Model):
    STATUS=[("TODO","To do"),("IN_PROGRESS","In progress"),("DONE","Done")]
    title=models.CharField(max_length=255); status=models.CharField(max_length=12,choices=STATUS,default="TODO"); assignee=models.ForeignKey(settings.AUTH_USER_MODEL,null=True,blank=True,on_delete=models.SET_NULL,related_name="assigned_tasks"); meeting=models.ForeignKey("meetings.Meeting",null=True,blank=True,on_delete=models.SET_NULL,related_name="tasks"); due_date=models.DateField(null=True,blank=True); created_at=models.DateTimeField(auto_now_add=True)
    class Meta: ordering=["-created_at","id"]
