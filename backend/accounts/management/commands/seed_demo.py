from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from accounts.models import User
from availability.models import Availability
from meetings.models import Meeting, Participant
from tasks.models import Task

class Command(BaseCommand):
    help="Create or update repeatable MeetBot demo data."
    def handle(self,*args,**options):
        specs=[("manager","Manager","MANAGER"),("priya","Priya","EMPLOYEE"),("rahul","Rahul","EMPLOYEE"),("amit","Amit","EMPLOYEE"),("sneha","Sneha","EMPLOYEE")]; users=[]
        for local,name,role in specs:
            user,_=User.objects.get_or_create(email=f"{local}@meetbot.dev",defaults={"first_name":name,"last_name":"MeetBot","role":role,"timezone":"Asia/Kolkata"})
            user.first_name=name; user.last_name="MeetBot"; user.role=role; user.timezone="Asia/Kolkata"; user.set_password("Demo@12345"); user.save(); users.append(user)
        for user in users:
            for day in range(5): Availability.objects.get_or_create(user=user,day_of_week=day,start_time="09:00",end_time="12:00")
            for day in range(5): Availability.objects.get_or_create(user=user,day_of_week=day,start_time="13:00",end_time="17:00")
        now=timezone.now(); start=now+timedelta(days=2); start=start.replace(hour=10,minute=0,second=0,microsecond=0)
        for i,status in enumerate(("DRAFT","SCHEDULED","COMPLETED","CANCELLED")):
            meeting,_=Meeting.objects.get_or_create(title=f"MeetBot demo meeting {status}",organizer=users[0],defaults={"duration_minutes":30,"range_start":start,"range_end":start+timedelta(days=7),"status":status})
            if status=="SCHEDULED": meeting.start=start; meeting.end=start+timedelta(minutes=30); meeting.save()
            for j,user in enumerate(users[:4]): Participant.objects.update_or_create(meeting=meeting,user=user,defaults={"response":"ACCEPTED" if j==0 or (i+j)%3==0 else "DECLINED" if (i+j)%3==1 else "PENDING"})
            if status=="COMPLETED": meeting.notes="Demo completed notes"; meeting.save()
            Task.objects.get_or_create(title=f"Demo task {i}",meeting=meeting,defaults={"assignee":users[(i+1)%len(users)],"status":["TODO","IN_PROGRESS","DONE","TODO"][i]})
        self.stdout.write(self.style.SUCCESS("MeetBot demo data is ready."))
