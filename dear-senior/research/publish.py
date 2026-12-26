"""Validate one public Dear Senior story issue, then upsert the date archive."""
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit
import json
import sys
CATEGORIES={"삶과 도전","가족과 관계","나눔과 유산"}
def valid(x):return isinstance(x,str) and bool(x.strip())
def link(x):
    if not valid(x):return False
    u=urlsplit(x)
    return u.scheme in ("https","http") and u.hostname and not u.username and not u.password
def check(ok,why):
    if not ok:raise ValueError(why)
def main():
    check(len(sys.argv)==2,"Usage: python3 dear-senior/research/publish.py dear-senior/research/YYYYMMDD.json")
    path=Path(sys.argv[1]);data=json.loads(path.read_text(encoding="utf-8"))
    day=date.fromisoformat(data["date"]);check(path.name==day.strftime("%Y%m%d")+".json","Incorrect date filename")
    check(all(valid(data.get(k)) for k in ("question","lead","decision")),"Missing article copy")
    items=data.get("items",[]);check(isinstance(items,list) and 1<=len(items)<=10,"Only verified 1–10 stories")
    if len(items)<10:check(valid(data.get("coverage")),"Explain coverage gaps")
    check(len(set(i["url"] for i in items))==len(items),"Duplicate primary sources")
    for i in items:
        check(i.get("category") in CATEGORIES,"Unknown category")
        check(isinstance(i.get("regions"),list) and i["regions"] and all(valid(r) for r in i["regions"]),"Missing region")
        check(all(valid(i.get(k)) for k in ("status","title","brief","fact","action","dateLabel","source")),"Empty item field")
        check(link(i["url"]) and (not i.get("support") or link(i["support"])),"Invalid source")
    manifest=path.with_name("issues.json")
    rows=json.loads(manifest.read_text(encoding="utf-8")) if manifest.exists() else []
    check(isinstance(rows,list) and all(date.fromisoformat(r["date"]) and valid(r.get("question")) for r in rows),"Invalid archive")
    rows=[r for r in rows if r["date"]!=data["date"]]+[{"date":data["date"],"question":data["question"]}]
    rows.sort(key=lambda r:r["date"],reverse=True)
    check(len(set(r["date"] for r in rows))==len(rows),"Duplicate dates")
    manifest.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Validated",data["date"],len(items),"stories")
if __name__=="__main__":main()
