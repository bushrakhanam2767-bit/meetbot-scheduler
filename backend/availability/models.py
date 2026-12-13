from django.conf import settings
from django.db import models
from django.core.exceptions import ValidationError
class Availability(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="availability")
    day_of_week = models.PositiveSmallIntegerField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    class Meta: ordering = ["day_of_week", "start_time", "id"]
    def clean(self):
        if self.day_of_week not in range(7): raise ValidationError({"day_of_week": "Must be between 0 and 6."})
        if self.end_time <= self.start_time: raise ValidationError({"end_time": "Must be after start_time."})
        if self.user_id and Availability.objects.filter(user_id=self.user_id, day_of_week=self.day_of_week).exclude(pk=self.pk).filter(start_time__lt=self.end_time, end_time__gt=self.start_time).exists(): raise ValidationError("Availability windows may not overlap.")
    def save(self, *args, **kwargs): self.full_clean(); return super().save(*args, **kwargs)
