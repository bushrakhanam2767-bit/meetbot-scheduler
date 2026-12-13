from rest_framework import serializers
from .models import Availability
class AvailabilitySerializer(serializers.ModelSerializer):
    start_time=serializers.TimeField(format="%H:%M",input_formats=["%H:%M","%H:%M:%S"])
    end_time=serializers.TimeField(format="%H:%M",input_formats=["%H:%M","%H:%M:%S"])
    class Meta:
        model=Availability; fields=("id", "day_of_week", "start_time", "end_time"); read_only_fields=("id",)
    def validate(self, attrs):
        day=attrs.get("day_of_week", getattr(self.instance, "day_of_week", None))
        if day is not None and day not in range(7): raise serializers.ValidationError({"day_of_week":"Must be between 0 and 6."})
        start=attrs.get("start_time", getattr(self.instance, "start_time", None)); end=attrs.get("end_time", getattr(self.instance, "end_time", None))
        if start and end and end <= start: raise serializers.ValidationError({"end_time": "Must be after start_time."})
        user=self.context["request"].user
        if day is not None and start and end and Availability.objects.filter(user=user, day_of_week=day, start_time__lt=end, end_time__gt=start).exclude(pk=getattr(self.instance,"pk",None)).exists(): raise serializers.ValidationError({"detail": "Availability windows may not overlap."})
        return attrs
    def create(self, data): return Availability.objects.create(user=self.context["request"].user, **data)
