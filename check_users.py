import django, os
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()
from accounts.models import User
print([(u.email, u.role) for u in User.objects.all()])
