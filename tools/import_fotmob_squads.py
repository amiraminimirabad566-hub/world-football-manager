#!/usr/bin/env python3
"""Import current team squads from FotMob's public website JSON endpoints.
FotMob has no official public developer API; endpoints are undocumented and can change.
"""
import json, re, sys, time, urllib.parse, urllib.request, urllib.error
from datetime import datetime, timezone
from pathlib import Path

BASE="https://www.fotmob.com/api/data"
DELAY=2.0
COUNTRIES={"England":"ENG","Spain":"ESP","Germany":"GER","Italy":"ITA","France":"FRA","Portugal":"POR","Netherlands":"NED","Saudi Arabia":"KSA","Qatar":"QAT","Japan":"JPN","South Korea":"KOR","Brazil":"BRA","Argentina":"ARG","USA":"USA","South Africa":"RSA","Iran":"IRN"}
ALIASES={
("England","Premier League"):["premier league"],
("Spain","La Liga"):["la liga","laliga"],
("Germany","Bundesliga"):["bundesliga"],
("Italy","Serie A"):["serie a"],
("France","Ligue 1"):["ligue 1"],
("Portugal","Primeira Liga"):["primeira liga","liga portugal"],
("Netherlands","Eredivisie"):["eredivisie"],
("Saudi Arabia","Pro League"):["saudi pro league","saudi professional league","pro league"],
("Qatar","Stars League"):["qatar stars league","stars league"],
("Japan","J1 League"):["j1 league"],
("South Korea","K League 1"):["k league 1"],
("Brazil","Serie A"):["brasileirao serie a","serie a"],
("Argentina","Copa de la Liga Profesional"):["liga profesional","primera division","copa de la liga profesional"],
("USA","Major League Soccer"):["major league soccer","mls"],
("South Africa","Premier Soccer League"):["premier soccer league","psl"],
("Iran","Persian Gulf Pro League"):["persian gulf pro league","persian gulf league"]
}
def norm(s): return re.sub(r"[^a-z0-9]","",str(s or "").lower())
def get_json(url):
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (compatible; WorldFootballManager/1.0)","Accept":"application/json,*/*","Referer":"https://www.fotmob.com/"})
    for n in range(5):
        try:
            with urllib.request.urlopen(req,timeout=40) as r: return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code not in (403,429,500,502,503,504) or n==4: raise
            time.sleep(10*(n+1))
        except Exception:
            if n==4: raise
            time.sleep(5*(n+1))
def flatten_leagues(data):
    out=[]
    def walk(x,code=None):
        if isinstance(x,dict):
            c=x.get("ccode") or x.get("ccode3") or code
            if x.get("id") is not None and x.get("name") and c: out.append({"id":x["id"],"name":x["name"],"ccode":c})
            for v in x.values():
                if isinstance(v,(dict,list)): walk(v,c)
        elif isinstance(x,list):
            for v in x: walk(v,code)
    walk(data)
    seen={}
    for x in out: seen[(str(x["id"]),str(x["ccode"]))]=x
    return list(seen.values())
class Client:
    def __init__(self): self.last=0; self.calls=0
    def get(self,route,params):
        wait=DELAY-(time.monotonic()-self.last)
        if wait>0: time.sleep(wait)
        url=BASE+"/"+route+"?"+urllib.parse.urlencode(params)
        result=get_json(url); self.last=time.monotonic(); self.calls+=1
        return result
def league_id(l, directory):
    if l.get("fotmob_id"): return int(l["fotmob_id"])
    code=COUNTRIES.get(l.get("country",""))
    names={norm(x) for x in ALIASES.get((l.get("country"),l.get("name")),[l.get("name","")])}
    found=[x for x in directory if norm(x["name"]) in names and (not code or str(x["ccode"]).upper()==code)]
    if not found: found=[x for x in directory if norm(x["name"]) in names]
    return int(found[0]["id"]) if found else None
def table_teams(payload):
    rows=[]
    def walk(x):
        if isinstance(x,dict):
            name=x.get("name") or x.get("teamName"); tid=x.get("id") or x.get("teamId")
            if name and tid is not None and {"played","pts","wins","draws","losses","scoresStr","goalConDiff","rank","idx"}.intersection(x): rows.append({"id":int(tid),"name":str(name)})
            for v in x.values():
                if isinstance(v,(dict,list)): walk(v)
        elif isinstance(x,list):
            for v in x: walk(v)
    walk(payload); unique={x["id"]:x for x in rows}; return list(unique.values())
def squad_players(payload):
    groups=[]
    def walk(x):
        if isinstance(x,dict):
            if isinstance(x.get("squad"),list): groups.extend(x["squad"])
            for k,v in x.items():
                if k!="squad" and isinstance(v,(dict,list)): walk(v)
        elif isinstance(x,list):
            for v in x: walk(v)
    walk(payload); out=[]; seen=set()
    for g in groups:
        if not isinstance(g,dict): continue
        title=g.get("title") or g.get("name") or ""
        for p in (g.get("members") or g.get("players") or []):
            if not isinstance(p,dict) or not p.get("name"): continue
            pid=p.get("id"); key=str(pid or norm(p["name"]))
            if key in seen: continue
            seen.add(key); role=p.get("role") or {}
            pos=(role.get("fallback") if isinstance(role,dict) else None) or p.get("position") or title or "Unknown"
            if isinstance(pos,dict): pos=pos.get("label") or pos.get("fallback") or "Unknown"
            photo=p.get("imageUrl") or p.get("photo") or (f"https://images.fotmob.com/image_resources/playerimages/{pid}.png" if pid else "")
            out.append({"player_id":pid,"name":p["name"],"position":str(pos),"age":p.get("age"),"nationality":p.get("cname") or p.get("ccode") or "","number":p.get("shirtNumber") or p.get("number"),"photo":photo,"source":"FotMob","season":"ترکیب فعلی"})
    return out
def main():
    path=Path(sys.argv[1] if len(sys.argv)>1 else "data/football-data.json")
    data=json.loads(path.read_text(encoding="utf-8")); clubs=data.get("clubs") or []; leagues=data.get("leagues") or []
    if not clubs or not leagues: raise SystemExit("No saved clubs/leagues; refusing to overwrite.")
    api=Client(); print("Loading FotMob league directory...")
    directory=flatten_leagues(api.get("allLeagues",{"locale":"en-GB"})); print("FotMob league entries:",len(directory))
    table_map={}
    for league in leagues:
        fid=league_id(league,directory)
        if not fid: print("NO LEAGUE ID:",league.get("country"),league.get("name")); continue
        league["fotmob_id"]=fid; league["logo"]=f"https://images.fotmob.com/image_resources/logo/leaguelogo/{fid}.png"
        code=COUNTRIES.get(league.get("country",""))
        params={"id":fid}
        if code: params["ccode3"]=code
        try:
            rows=table_teams(api.get("leagues",params)); table_map[str(league.get("id"))]=rows
            print("LEAGUE",league.get("name"),league.get("country"),"teams",len(rows))
        except Exception as e: print("LEAGUE ERROR",league.get("name"),str(e)[:160])
    aliases={"afcbournemouth":"bournemouth","manchesterunited":"manutd","manchestercity":"mancity","tottenhamhotspur":"tottenham","internazionale":"inter","parissaintgermain":"psg","alhilalsaudifc":"alhilal","alittihadfc":"alittihad","tractorsazi":"tractor","sepahanfc":"sepahan"}
    matched=0
    for league in leagues:
        rows=table_map.get(str(league.get("id")),[])
        for club in [c for c in clubs if str(c.get("league_id"))==str(league.get("id"))]:
            n=norm(club.get("name")); target=aliases.get(n,n)
            match=next((r for r in rows if aliases.get(norm(r["name"]),norm(r["name"]))==target),None)
            if match:
                club["fotmob_id"]=match["id"]; club["logo"]=f"https://images.fotmob.com/image_resources/logo/teamlogo/{match['id']}.png"; matched+=1
    old_by_team={}
    for row in data.get("squads",[]): old_by_team.setdefault(str(row.get("team_id")),[]).append(row)
    result=[]; ok=0; total=0; failed=[]; stamp=datetime.now(timezone.utc).isoformat()
    for i,club in enumerate(clubs,1):
        fid=club.get("fotmob_id")
        if not fid:
            result.extend(old_by_team.get(str(club.get("id")),[])); failed.append({"club":club.get("name"),"reason":"FotMob team ID not found"}); continue
        try:
            payload=api.get("teams",{"id":int(fid),"tab":"overview","type":"team","timeZone":"UTC"})
            players=squad_players(payload)
            if not players:
                result.extend(old_by_team.get(str(club.get("id")),[])); failed.append({"club":club.get("name"),"reason":"FotMob returned no squad"}); print(f"[{i}/{len(clubs)}] EMPTY {club.get('name')}"); continue
            for p in players: p.update({"team_id":club.get("id"),"club":club.get("name")})
            result.extend(players); ok+=1; total+=len(players)
            club["squad_source"]="FotMob"; club["squad_updated_at"]=stamp
            print(f"[{i}/{len(clubs)}] OK {club.get('name')}: {len(players)}")
        except Exception as e:
            result.extend(old_by_team.get(str(club.get("id")),[])); failed.append({"club":club.get("name"),"reason":str(e)[:180]}); print(f"[{i}/{len(clubs)}] ERROR {club.get('name')}: {str(e)[:140]}")
    data["squads"]=result
    data["squad_refresh"]={"source":"FotMob public website JSON","updated_at":stamp,"requests":api.calls,"clubs_matched_to_fotmob":matched,"teams_with_squads":ok,"players_imported":total,"teams_missing":len(failed),"errors":failed}
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(f"DONE teams={ok}, players={total}, missing={len(failed)}, requests={api.calls}")
if __name__=="__main__": main()
