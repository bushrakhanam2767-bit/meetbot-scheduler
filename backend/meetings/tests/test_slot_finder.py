from datetime import datetime, time, timedelta, timezone
from meetings.services.slot_finder import Interval, expand_weekly, find_common_slots, merge, subtract
UTC=timezone.utc
MON=datetime(2027,1,4,tzinfo=UTC)
def iv(hour, end): return Interval(MON+timedelta(hours=hour),MON+timedelta(hours=end))
def people(a,b): return [([(0,time(a,0),time(a+3,0))],"UTC"), ([(0,time(b,0),time(b+3,0))],"UTC")]
def test_partial_overlap():
    slots=find_common_slots(people(9,10),[],60,MON,MON+timedelta(days=1),MON-timedelta(days=1)); assert [(x.start.hour,x.end.hour) for x in slots]==[(10,11),(11,12)]
def test_no_common_slot():
    p=[([(0,time(9),time(10))],"UTC"), ([(0,time(11),time(12))],"UTC")]; assert find_common_slots(p,[],30,MON,MON+timedelta(days=1),MON-timedelta(days=1))==[]
def test_busy_subtracted():
    p=people(9,10); busy=[iv(10,11)]; slots=find_common_slots(p,busy,60,MON,MON+timedelta(days=1),MON-timedelta(days=1)); assert [(x.start.hour,x.end.hour) for x in slots]==[(11,12)]
def test_back_to_back_busy_does_not_block():
    p=[([(0,time(9),time(12))],"UTC")]; slots=find_common_slots(p,[iv(8,9)],60,MON,MON+timedelta(days=1),MON-timedelta(days=1)); assert slots[0].start==iv(9,10).start
def test_timezones():
    p=[([(0,time(14),time(18))],"Asia/Kolkata"), ([(0,time(9),time(11))],"Europe/London")]; slots=find_common_slots(p,[],60,MON,MON+timedelta(days=1),MON-timedelta(days=1)); assert [(x.start.hour,x.end.hour) for x in slots]==[(9,10),(10,11)]
def test_limit_duration_and_empty_availability():
    p=[([(0,time(0),time(8))],"UTC")]; assert len(find_common_slots(p,[],15,MON,MON+timedelta(days=1),MON-timedelta(days=1)))==5; assert find_common_slots(p,[],600,MON,MON+timedelta(days=1),MON-timedelta(days=1))==[]; assert find_common_slots([([],"UTC")],[],15,MON,MON+timedelta(days=1),MON-timedelta(days=1))==[]
def test_past_time_excluded_and_adjacent_merged():
    p=[([(0,time(9),time(10)),(0,time(10),time(12))],"UTC")]; slots=find_common_slots(p,[],60,MON,MON+timedelta(days=1),MON+timedelta(hours=9,minutes=31)); assert slots[0].start==MON+timedelta(hours=9,minutes=45); assert len(merge([iv(9,10),iv(10,11)]))==1
