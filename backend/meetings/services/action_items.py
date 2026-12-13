import re
from datetime import date, timedelta
from typing import Protocol

class ActionItemExtractor(Protocol):
    def extract(self, notes: str, participants: list[dict], reference_date: date) -> list[tuple[str,int|None,date|None]]: ...

class RuleBasedExtractor:
    def extract(self, notes, participants, reference_date):
        names={}
        for person in participants:
            user=person["user"] if "user" in person else person
            for key in (user.get("first_name","").strip(),user.get("email","").split("@")[0]):
                if key:
                    matches=names.setdefault(key.casefold(),[])
                    if user["id"] not in matches: matches.append(user["id"])
        results=[]
        for line in re.split(r"[\r\n]+|(?<=[.!?])\s+",notes):
            line=re.sub(r"^\s*(?:[-*•]+|\d+[.)])\s*", "", line).strip().rstrip(".!?")
            if not line: continue
            assignee=None; title=None
            m=re.match(r"^(?:TODO|Action):\s*(.+)$",line,re.I)
            if m:
                title=m.group(1).strip(); n=re.match(r"^([^:]+?)\s+-\s+(.+)$",title) if line.lower().startswith("action:") else None
                if n:
                    ids=names.get(n.group(1).casefold(),[]); assignee=ids[0] if len(ids)==1 else None; title=n.group(2).strip()
            m=re.match(r"^@([^\s]+)\s+(.+)$",line)
            if not title and m:
                ids=names.get(m.group(1).casefold(),[]); assignee=ids[0] if len(ids)==1 else None; title=m.group(2).strip()
            m=re.match(r"^([\w.-]+)\s+(?:will|should|needs to|to)\s+(.+)$",line,re.I)
            if not title and m:
                ids=names.get(m.group(1).casefold(),[])
                if ids: assignee=ids[0] if len(ids)==1 else None; title=m.group(2).strip()
            if not title: continue
            due=None
            d=re.search(r"\s+by\s+(\d{4}-\d{2}-\d{2}|tomorrow|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*$",title,re.I)
            if d:
                value=d.group(1); title=title[:d.start()].strip()
                if value.casefold()=="tomorrow": due=reference_date+timedelta(days=1)
                elif re.fullmatch(r"\d{4}-\d{2}-\d{2}",value): due=date.fromisoformat(value)
                else:
                    day=["monday","tuesday","wednesday","thursday","friday","saturday","sunday"].index(value.casefold()); due=reference_date+timedelta(days=(day-reference_date.weekday())%7 or 7)
            if title: results.append((title,assignee,due))
        return results
