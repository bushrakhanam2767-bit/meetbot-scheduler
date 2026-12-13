from rest_framework import serializers
from .models import User, valid_timezone

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User; fields = ("id", "email", "first_name", "last_name", "role", "timezone"); read_only_fields = ("id",)

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    class Meta:
        model = User; fields = ("email", "password", "first_name", "last_name", "role", "timezone")
    def validate_timezone(self, value):
        try: valid_timezone(value)
        except Exception as exc: raise serializers.ValidationError(str(exc))
        return value
    def create(self, data): return User.objects.create_user(**data)

class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(); password = serializers.CharField(write_only=True)
    def validate(self, attrs):
        from django.contrib.auth import authenticate
        user = authenticate(email=attrs["email"], password=attrs["password"])
        if not user: raise serializers.ValidationError({"detail": "Invalid email or password."})
        from rest_framework_simplejwt.tokens import RefreshToken
        token = RefreshToken.for_user(user); return {"access": str(token.access_token), "refresh": str(token)}
