#!/usr/bin/env python3
import json, os, sys, time, urllib.parse, urllib.request
from pathlib import Path
BASE="https://v3.football.api-sports.io"
SEASONS=[2026,2025,2024,2023]
TARGETS=[
("England",["Premier League"]),("Spain",["La Liga"]),("Germany",["Bundesliga"]),
("Italy",["Serie A"]),("France",["Ligue 1"]),("Portugal",["Primeira Liga","Liga Portugal"]),
("Netherlands",["Eredivisie"]),("Saudi Arabia",["Pro League"]),("Qatar",["Stars League"]),
("Japan",["J1 League","J League"]),("South Korea",["K League 1"]),("Brazil",["Serie A"]),
("Argentina",["Liga Profesional","Primera División"]),("USA",["Major League Soccer","MLS"]),
("South Africa",["Premier Soccer League"]),("Iran",["Persian Gulf Pro League"])]
class Api:
 def __init__(self,key): self.key=key; self.calls=0; self.last_call=0
 def get(self,path,params=None):
  if self.calls>=90: raise RuntimeError("90-request safety cap reached")
  url=BASE+"/"+path+("?"+urllib.parse.urlencode(params) if params else "")
  for attempt in range(2):
   wait=6.3-(time.monotonic()-self.last_call)
   if wait>0: time.sleep(wait)
   req=urllib.request.Request(url,headers={"x-apisports-key":self.key,"User-Agent":"WorldFootballManager/1.0"})
   self.calls+=1
   with urllib.request.urlopen(req,timeout=40) as r: data=json.loads(r.read().decode("utf-8"))
   self.last_call=time.monotonic()
   if data.get("errors"):
    if "rateLimit" in str(data.get("errors")) and attempt==0:
     print("API minute limit reached; waiting 65 seconds before retry.")
     time.sleep(65)
     continue
    raise RuntimeError(str(data["errors"]))
   return data.get("response",[])
  raise RuntimeError("API request rate limit persisted after retry.")
def n(s): return "".join(x.lower() for x in str(s or "") if x.isalnum())
def main():
 key=os.environ.get("API_FOOTBALL_KEY","").strip()
 if not key: raise SystemExit("Missing API_FOOTBALL_KEY secret.")
 api=Api(key); season=None; leagues=[]
 for y in SEASONS:
  try:
   leagues=api.get("leagues",{"season":y})
   if leagues: season=y; break
  except Exception as e: print("League season unavailable:",y,str(e)[:200])
 if not season: raise SystemExit("No supported season returned by API-Football.")
 clubs=[]; squads=[]; coaches=[]; chosen_leagues=[]; errors=[]
 for country,aliases in TARGETS:
  candidates=[]
  for x in leagues:
   lg=x.get("league") or {}; co=x.get("country") or {}
   lname=n(lg.get("name"))
   if n(co.get("name"))==n(country) and any(n(a) in lname or lname in n(a) for a in aliases): candidates.append(x)
  if not candidates:
   errors.append("Coverage missing: "+country+" / "+"/".join(aliases)); continue
  item=candidates[0]; lg=item.get("league") or {}; lid=lg.get("id"); lname=lg.get("name") or aliases[0]
  try: team_rows=api.get("teams",{"league":lid,"season":season})
  except Exception as e: errors.append("Teams "+country+": "+str(e)[:180]); continue
  league_clubs=[]
  for tr in team_rows:
   t=tr.get("team") or {}; v=tr.get("venue") or {}
   if not t.get("id"): continue
   c={"id":t["id"],"name":t.get("name") or "Unknown","country":country,"league":lname,"league_id":lid,"season":season,"logo":t.get("logo") or "","venue":v.get("name") or "","city":v.get("city") or "","capacity":v.get("capacity"),"source":"API-Football"}
   clubs.append(c); league_clubs.append(c)
  if not league_clubs: continue
  ids=[]
  try:
   standings=api.get("standings",{"league":lid,"season":season})
   table=[]
   for group in standings:
    for rows in (group.get("league") or {}).get("standings",[]): table.extend(rows)
   for e in sorted(table,key=lambda z:z.get("rank",999)):
    tid=(e.get("team") or {}).get("id")
    if tid and tid not in ids: ids.append(tid)
    if len(ids)>=2: break
  except Exception as e: errors.append("Standings "+country+": "+str(e)[:150])
  for c in league_clubs:
   if len(ids)>=2: break
   if c["id"] not in ids: ids.append(c["id"])
  squad_team_ids=[c["id"] for c in league_clubs] if country=="England" and lname=="Premier League" else ids[:2]
  for tid in squad_team_ids:
   c=next((x for x in league_clubs if x["id"]==tid),None)
   if not c: continue
   try:
    for g in api.get("players/squads",{"team":tid}):
     for p in g.get("players",[]):
      squads.append({"team_id":tid,"club":c["name"],"player_id":p.get("id"),"name":p.get("name") or "","position":p.get("position") or "Unknown","age":p.get("age"),"number":p.get("number"),"photo":p.get("photo") or "","source":"API-Football"})
   except Exception as e: errors.append("Squad "+c["name"]+": "+str(e)[:150])
  chosen_leagues.append({"id":lid,"name":lname,"country":country,"teams":len(league_clubs),"featured_team_ids":ids[:2],"logo":lg.get("logo") or "","flag":(item.get("country") or {}).get("flag") or ""})
 dest=Path(sys.argv[1] if len(sys.argv)>1 else "data/football-data.json")
 old={}
 if dest.exists():
  try: old=json.loads(dest.read_text(encoding="utf-8"))
  except Exception: old={}
 # Preserve official Premier League squad names and shirt numbers if the API omits a player.
 by_club={n(c["name"]):c for c in clubs}
 by_team_number={(str(p.get("team_id")),str(p.get("number"))):p for p in squads if p.get("number") not in (None,"")}
 by_team_name={(str(p.get("team_id")),n(p.get("name"))):p for p in squads}
 for p in old.get("squads",[]):
  if p.get("source")!="Premier League Official": continue
  c=by_club.get(n(p.get("club")))
  if not c or c.get("league_id")!=39: continue
  tid=str(c["id"]); num=str(p.get("number") or "")
  match=by_team_number.get((tid,num)) if num else None
  if not match: match=by_team_name.get((tid,n(p.get("name"))))
  if match:
   if not match.get("name"): match["name"]=p.get("name","")
  else:
   squads.append({"team_id":c["id"],"club":c["name"],"player_id":None,"name":p.get("name",""),"position":"Unknown","age":None,"number":p.get("number"),"photo":"","source":"Premier League Official"})
 dest.parent.mkdir(parents=True,exist_ok=True)
 payload={"available":bool(clubs),"source":"API-Football","provider":"API-Football","season":str(season),"roster_type":"current registered squads","clubs":clubs,"squads":squads,"coaches":coaches,"leagues":chosen_leagues,"league_references":old.get("league_references",[]),"supplemental_sources":old.get("supplemental_sources",[]),"api_calls":api.calls,"errors":errors,"reason":None if clubs else "No club records returned."}
 dest.write_text(json.dumps(payload,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
 print(f"Imported {len(chosen_leagues)} leagues, {len(clubs)} clubs, {len(squads)} player rows, {len(coaches)} coaches; season reference={season}; API calls={api.calls}")
 if not clubs: raise SystemExit("No clubs imported.")
if __name__=="__main__": main()
