from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.core.exceptions import ValidationError
from django.db import models

def valid_timezone(value):
    try: ZoneInfo(value)
    except (ZoneInfoNotFoundError, TypeError): raise ValidationError("Enter a valid IANA timezone.")

class UserManager(BaseUserManager):
    use_in_migrations = True
    def _create_user(self, email, password, **extra):
        if not email: raise ValueError("Email is required")
        user = self.model(email=self.normalize_email(email), **extra); user.set_password(password); user.save(using=self._db); return user
    def create_user(self, email, password=None, **extra):
        extra.setdefault("is_staff", False); extra.setdefault("is_superuser", False); return self._create_user(email, password, **extra)
    def create_superuser(self, email, password=None, **extra):
        extra.setdefault("is_staff", True); extra.setdefault("is_superuser", True); extra.setdefault("role", "MANAGER")
        return self._create_user(email, password, **extra)

class User(AbstractUser):
    username = None
    email = models.EmailField(unique=True)
    ROLE_CHOICES = [("MANAGER", "Manager"), ("EMPLOYEE", "Employee")]
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default="EMPLOYEE")
    timezone = models.CharField(max_length=64, default="Asia/Kolkata", validators=[valid_timezone])
    USERNAME_FIELD = "email"; REQUIRED_FIELDS = []
    objects = UserManager()
