from rest_framework import viewsets, permissions
from .models import Availability
from .serializers import AvailabilitySerializer
class AvailabilityViewSet(viewsets.ModelViewSet):
    serializer_class=AvailabilitySerializer; permission_classes=[permissions.IsAuthenticated]; http_method_names=["get", "post", "delete", "head", "options"]
    def get_queryset(self): return Availability.objects.filter(user=self.request.user).order_by("day_of_week", "start_time", "id")
