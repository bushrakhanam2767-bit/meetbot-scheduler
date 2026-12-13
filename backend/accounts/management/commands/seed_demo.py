from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from accounts.models import User
from availability.models import Availability
from meetings.models import Meeting, Participant
from tasks.models import Task

class Command(BaseCommand):
    help="Create or update repeatable MeetBot demo data for manager@meetbot.dev."
    def handle(self,*args,**options):
        specs=[("manager","Manager","MANAGER"),("priya","Priya","EMPLOYEE"),("rahul","Rahul","EMPLOYEE"),("amit","Amit","EMPLOYEE"),("sneha","Sneha","EMPLOYEE")]; users=[]
        for local,name,role in specs:
            user,_=User.objects.get_or_create(email=f"{local}@meetbot.dev",defaults={"first_name":name,"last_name":"MeetBot","role":role,"timezone":"Asia/Kolkata"})
            user.first_name=name; user.last_name="MeetBot"; user.role=role; user.timezone="Asia/Kolkata"; user.set_password("Demo@12345"); user.save(); users.append(user)
        manager=users[0]
        for user in users:
            for day in range(5): Availability.objects.get_or_create(user=user,day_of_week=day,start_time="09:00",end_time="12:00")
            for day in range(5): Availability.objects.get_or_create(user=user,day_of_week=day,start_time="13:00",end_time="17:00")
        Meeting.objects.filter(organizer=manager,title__startswith="MeetBot demo meeting").delete()
        Task.objects.filter(assignee=manager,title__startswith="Demo task").delete()
        base=timezone.now().replace(hour=10,minute=0,second=0,microsecond=0)+timedelta(days=1)
        for i in range(3):
            start=base+timedelta(days=i)
            meeting,_=Meeting.objects.update_or_create(title=f"MeetBot demo meeting {i+1}",organizer=manager,defaults={"duration_minutes":30,"range_start":start,"range_end":start+timedelta(days=7),"status":"SCHEDULED","start":start,"end":start+timedelta(minutes=30)})
            Participant.objects.update_or_create(meeting=meeting,user=manager,defaults={"response":"ACCEPTED"})
        for i in range(4):
            Task.objects.update_or_create(title=f"Demo task {i+1}",defaults={"assignee":manager,"status":"TODO","meeting":None,"due_date":None})
        self.stdout.write(self.style.SUCCESS("MeetBot demo data is ready."))
