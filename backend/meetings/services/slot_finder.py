"""Pure weekly availability and interval scheduling helpers."""
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo
from typing import Iterable, Sequence
from math import ceil

UTC = timezone.utc
@dataclass(frozen=True, order=True)
class Interval:
    start: datetime
    end: datetime
    def __post_init__(self):
        if self.start.tzinfo is None or self.end.tzinfo is None: raise ValueError("Intervals must be timezone-aware")
        if self.end <= self.start: raise ValueError("Interval end must follow start")
    def __iter__(self): return iter((self.start, self.end))

def _iv(item): return item if isinstance(item, Interval) else Interval(item[0], item[1])
def merge(intervals: Iterable[Interval]) -> list[Interval]:
    items=sorted((_iv(x) for x in intervals), key=lambda x:(x.start,x.end)); out=[]
    for cur in items:
        if out and cur.start <= out[-1].end: out[-1]=Interval(out[-1].start,max(out[-1].end,cur.end))
        else: out.append(cur)
    return out

def expand_weekly(windows, tz_name: str, range_start: datetime, range_end: datetime) -> list[Interval]:
    """windows contain (day_of_week, start_time, end_time)."""
    zone=ZoneInfo(tz_name); lo=range_start.astimezone(UTC); hi=range_end.astimezone(UTC); out=[]
    d=lo.astimezone(zone).date()-timedelta(days=1); final=hi.astimezone(zone).date()+timedelta(days=1)
    while d <= final:
        for weekday, start_time, end_time in windows:
            if d.weekday()!=weekday: continue
            st=start_time if isinstance(start_time,time) else time.fromisoformat(str(start_time))
            en=end_time if isinstance(end_time,time) else time.fromisoformat(str(end_time))
            a=datetime.combine(d,st,zone).astimezone(UTC); b=datetime.combine(d,en,zone).astimezone(UTC)
            a=max(a,lo); b=min(b,hi)
            if a<b: out.append(Interval(a,b))
        d+=timedelta(days=1)
    return merge(out)

def intersect(a: Sequence[Interval], b: Sequence[Interval]) -> list[Interval]:
    left=merge(a); right=merge(b); i=j=0; out=[]
    while i<len(left) and j<len(right):
        start=max(left[i].start,right[j].start); end=min(left[i].end,right[j].end)
        if start<end: out.append(Interval(start,end))
        if left[i].end<right[j].end: i+=1
        else: j+=1
    return merge(out)

def subtract(free: Sequence[Interval], busy: Sequence[Interval]) -> list[Interval]:
    blocks=merge(busy); out=[]
    for window in merge(free):
        cursor=window.start
        for block in blocks:
            if block.end<=cursor: continue
            if block.start>=window.end: break
            if block.start>cursor: out.append(Interval(cursor,min(block.start,window.end)))
            cursor=max(cursor,block.end)
            if cursor>=window.end: break
        if cursor<window.end: out.append(Interval(cursor,window.end))
    return out

def generate_slots(free: Sequence[Interval], duration: int, limit: int=5, step: timedelta=timedelta(minutes=15)) -> list[Interval]:
    if duration<=0 or limit<=0: return []
    length=timedelta(minutes=duration); out=[]
    for window in merge(free):
        seconds=int(step.total_seconds()); epoch=window.start.timestamp(); aligned=datetime.fromtimestamp(ceil(epoch/seconds)*seconds,tz=UTC)
        cursor=aligned
        while cursor+length<=window.end and len(out)<limit:
            out.append(Interval(cursor,cursor+length)); cursor+=length
        if len(out)>=limit: break
    return out

def find_common_slots(people, busy, duration, range_start, range_end, now, limit=5):
    effective=max(range_start.astimezone(UTC),now.astimezone(UTC)); hi=range_end.astimezone(UTC)
    if not people or effective>=hi or any(not windows for windows,_tz in people): return []
    common=None
    for windows,tz_name in people:
        expanded=expand_weekly(windows,tz_name,effective,hi)
        common=expanded if common is None else intersect(common,expanded)
        if not common: return []
    return generate_slots(subtract(common,busy),duration,limit)
