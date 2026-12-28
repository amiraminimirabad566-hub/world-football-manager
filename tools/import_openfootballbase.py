#!/usr/bin/env python3
"""Build a compact, provenance-preserving JSON snapshot from OpenFootballBase Parquet exports."""
import json, sys
from pathlib import Path
from datetime import date, datetime

def serial(v):
    if isinstance(v, (date, datetime)): return v.isoformat()
    if hasattr(v, "item"):
        try: return v.item()
        except Exception: pass
    return v

def read_table(con, files):
    out=[]
    for f in files:
        try:
            cur=con.execute("SELECT * FROM read_parquet(?)", [str(f)])
            cols=[d[0] for d in cur.description]
            for row in cur.fetchall():
                out.append({k:serial(v) for k,v in zip(cols,row)})
        except Exception as e:
            print(f"Skipping {f}: {e}", file=sys.stderr)
    return out

def main():
    root=Path(sys.argv[1]) if len(sys.argv)>1 else Path("/tmp/openfootballbase")
    dest=Path(sys.argv[2]) if len(sys.argv)>2 else Path("data/football-data.json")
    dest.parent.mkdir(parents=True, exist_ok=True)
    files=list(root.rglob("*.parquet")) if root.exists() else []
    try:
        import duckdb
    except Exception:
        duckdb=None
    if not files or duckdb is None:
        payload={"available":False,"reason":"The public data release was not available during this build.","season":"2026-27","clubs":[],"squads":[],"coaches":[],"source":"OpenFootballBase"}
    else:
        con=duckdb.connect(":memory:")
        def matching(table):
            return [f for f in files if f.parent.name.lower()==table.lower() or f.stem.lower().startswith(table.lower()+".")]
        squad_files=[f for f in files if f.parent.name.lower()=="squad"]
        target=[f for f in squad_files if "2026-27" in f.name]
        season="2026-27"
        if not target and squad_files:
            def season_key(f):
                import re
                m=re.search(r"(20\d{2})[-_](\d{2})", f.name)
                return int(m.group(1))*100+int(m.group(2)) if m else 0
            latest=max(squad_files,key=season_key)
            target=[latest]
            import re
            m=re.search(r"(20\d{2})[-_](\d{2})", latest.name)
            season=(m.group(1)+"-"+m.group(2)) if m else "latest-available"
        clubs=read_table(con,matching("club"))
        club_seasons=read_table(con,matching("club_season"))
        competitions=read_table(con,matching("competition"))
        countries=read_table(con,matching("country"))
        squads=read_table(con,target)
        coaches=read_table(con,matching("coach"))
        payload={"available":bool(squads),"reason":None if squads else "No squad parquet file was found in the release.","season":season,"clubs":clubs,"club_seasons":club_seasons,"competitions":competitions,"countries":countries,"squads":squads,"coaches":coaches,"source":"OpenFootballBase","sourceUrl":"https://florentfougeres.github.io/OpenFootballBase/","dataLicense":"Wikipedia-derived squad data: CC BY-SA 4.0; Wikidata: CC0. Club logos may have separate rights."}
        con.close()
    dest.write_text(json.dumps(payload,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(f"Wrote {dest}: {len(payload.get('clubs',[]))} club records, {len(payload.get('squads',[]))} squad rows, season={payload.get('season')}")

if __name__=="__main__": main()
