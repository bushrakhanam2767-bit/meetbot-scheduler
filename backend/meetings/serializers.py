from rest_framework import serializers
from .models import Meeting, Participant
from accounts.models import User
from accounts.serializers import UserSerializer
class ParticipantSerializer(serializers.ModelSerializer):
    user=UserSerializer(read_only=True)
    class Meta: model=Participant; fields=("user","response")
class MeetingSerializer(serializers.ModelSerializer):
    organizer=UserSerializer(read_only=True); participants=ParticipantSerializer(many=True,read_only=True)
    participant_ids=serializers.ListField(child=serializers.IntegerField(),write_only=True,required=False)
    def get_fields(self):
        fields=super().get_fields()
        if self.instance is None: fields["status"].read_only=True
        return fields
    class Meta:
        model=Meeting; fields=("id","title","duration_minutes","organizer","participants","participant_ids","range_start","range_end","start","end","status","notes","created_at"); read_only_fields=("id","organizer","participants","start","end","notes","created_at")
    def validate(self, data):
        a=data.get("range_start",getattr(self.instance,"range_start",None)); b=data.get("range_end",getattr(self.instance,"range_end",None))
        if a and b and (b<=a or (b-a).total_seconds()>30*86400): raise serializers.ValidationError({"range_end":"Must follow range_start and be within 30 days."})
        dur=data.get("duration_minutes",getattr(self.instance,"duration_minutes",None))
        if dur is not None and not 15<=dur<=480: raise serializers.ValidationError({"duration_minutes":"Must be between 15 and 480."})
        if self.instance and self.partial:
            extra=set(data)-{"title","status"}
            if extra: raise serializers.ValidationError({key:"This field may not be changed." for key in extra})
            status=data.get("status")
            if status:
                valid=(self.instance.status in ("DRAFT","SCHEDULED") and status=="CANCELLED") or (self.instance.status=="SCHEDULED" and status=="COMPLETED")
                if not valid: raise serializers.ValidationError({"status":"Invalid status transition."})
        return data
    def create(self,data):
        ids=data.pop("participant_ids",[]); meeting=Meeting.objects.create(organizer=self.context["request"].user,**data)
        Participant.objects.get_or_create(meeting=meeting,user=meeting.organizer,defaults={"response":"ACCEPTED"})
        valid_ids=set(User.objects.filter(pk__in=set(ids)).values_list("id",flat=True))
        if valid_ids != set(ids):
            from rest_framework.exceptions import ValidationError
            meeting.delete(); raise ValidationError({"participant_ids":"One or more users do not exist."})
        for uid in set(ids):
            user=User.objects.filter(pk=uid).first()
            if user: Participant.objects.get_or_create(meeting=meeting,user=user)
        return meeting
