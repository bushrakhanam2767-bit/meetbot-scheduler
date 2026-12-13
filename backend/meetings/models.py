from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
class Meeting(models.Model):
    STATUS=[("DRAFT","Draft"),("SCHEDULED","Scheduled"),("COMPLETED","Completed"),("CANCELLED","Cancelled")]
    title=models.CharField(max_length=255); duration_minutes=models.PositiveSmallIntegerField(); organizer=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name="organized_meetings")
    range_start=models.DateTimeField(); range_end=models.DateTimeField(); start=models.DateTimeField(null=True,blank=True); end=models.DateTimeField(null=True,blank=True); status=models.CharField(max_length=10,choices=STATUS,default="DRAFT"); notes=models.TextField(blank=True); reminder_sent_at=models.DateTimeField(null=True,blank=True); created_at=models.DateTimeField(auto_now_add=True); updated_at=models.DateTimeField(auto_now=True)
    class Meta: ordering=["-created_at","id"]; indexes=[models.Index(fields=["status","start"])]
    def clean(self):
        if self.duration_minutes not in range(15,481): raise ValidationError({"duration_minutes":"Must be between 15 and 480."})
        if self.range_end <= self.range_start: raise ValidationError({"range_end":"Must be after range_start."})
        if (self.range_end-self.range_start).days > 30 or (self.range_end-self.range_start).total_seconds()>30*86400: raise ValidationError({"range_end":"Range may not exceed 30 days."})
class Participant(models.Model):
    RESPONSE=[("PENDING","Pending"),("ACCEPTED","Accepted"),("DECLINED","Declined")]
    meeting=models.ForeignKey(Meeting,on_delete=models.CASCADE,related_name="participants"); user=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name="meeting_participations"); response=models.CharField(max_length=10,choices=RESPONSE,default="PENDING")
    class Meta: unique_together=[("meeting","user")]; ordering=["id"]
