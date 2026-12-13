from rest_framework import generics, permissions, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import User
from .serializers import UserSerializer, RegisterSerializer, LoginSerializer

class RegisterView(generics.CreateAPIView):
    permission_classes = [permissions.AllowAny]; serializer_class = RegisterSerializer
    def create(self, request, *args, **kwargs):
        s = self.get_serializer(data=request.data); s.is_valid(raise_exception=True); user=s.save(); return Response(UserSerializer(user).data, status=201)
class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    def post(self, request):
        s=LoginSerializer(data=request.data); s.is_valid(raise_exception=True); return Response(s.validated_data)
class MeView(generics.RetrieveAPIView):
    serializer_class=UserSerializer
    def get_object(self): return self.request.user
class UserListView(generics.ListAPIView):
    serializer_class=UserSerializer; filter_backends=[filters.SearchFilter]; search_fields=["first_name", "last_name", "email"]
    def get_queryset(self): return User.objects.order_by("id")
