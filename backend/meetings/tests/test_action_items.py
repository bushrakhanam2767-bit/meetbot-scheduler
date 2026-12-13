from datetime import date
from meetings.services.action_items import RuleBasedExtractor

def test_extract_action_items():
    people=[{"user":{"id":1,"first_name":"Priya","email":"priya@example.com"}},{"user":{"id":2,"first_name":"Rahul","email":"rahul@example.com"}}]
    result=RuleBasedExtractor().extract("Priya will fix the login bug by Friday\n@rahul write API tests\nTODO: update the docs\nWe will discuss this later.",people,date(2027,1,4))
    assert result==[("fix the login bug",1,date(2027,1,8)),("write API tests",2,None),("update the docs",None,None)]

def test_action_name_ambiguity_and_date():
    people=[{"user":{"id":1,"first_name":"Priya","email":"priya@one.test"}},{"user":{"id":2,"first_name":"Priya","email":"priya@two.test"}}]
    result=RuleBasedExtractor().extract("Priya should review plan by tomorrow\nAction: Priya - send update by 2027-02-01",people,date(2027,1,4))
    assert result==[("review plan",None,date(2027,1,5)),("send update",None,date(2027,2,1))]
