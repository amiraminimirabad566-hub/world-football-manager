#!/usr/bin/env python3
"""Download the public OpenFootballBase website's current-season Parquet snapshot."""
import json, re, sys, urllib.request
from pathlib import Path
BASE="https://florentfougeres.github.io/OpenFootballBase/"
MANIFEST_URL=BASE+"data/manifest.json"
TABLES={"club","club_season","competition","country","coach","season"}

def paths_in(obj):
    found=set()
    def walk(x, key=""):
        if isinstance(x, dict):
            for k,v in x.items():
                if isinstance(k,str) and k.lower().endswith(".parquet"):
                    found.add(k)
                walk(v, k)
        elif isinstance(x, list):
            for v in x: walk(v,key)
        elif isinstance(x,str) and x.lower().endswith(".parquet"):
            found.add(x)
    walk(obj)
    return found

def main():
    out=Path(sys.argv[1] if len(sys.argv)>1 else "/tmp/ofb/extracted")
    out.mkdir(parents=True,exist_ok=True)
    req=urllib.request.Request(MANIFEST_URL,headers={"User-Agent":"WorldFootballManager/1.0"})
    with urllib.request.urlopen(req,timeout=45) as r:
        manifest=json.load(r)
    paths=paths_in(manifest)
    selected=[]
    for p in paths:
        clean=p.lstrip("./")
        low=clean.lower()
        base=Path(clean).name.lower()
        table=Path(clean).parent.name.lower()
        is_current_squad=(("squad" in low) and ("2026-27" in low or "2026_27" in low))
        is_core=(table in TABLES or base.split(".")[0] in TABLES)
        if is_current_squad or is_core:
            selected.append(clean)
    if not selected:
        raise SystemExit("No current-season squad or core Parquet paths were found in manifest.json")
    downloaded=0
    for p in sorted(selected):
        if ".." in Path(p).parts:
            continue
        rel=p[5:] if p.startswith("data/") else p
        target=out/rel
        target.parent.mkdir(parents=True,exist_ok=True)
        url=BASE+(p if p.startswith("data/") else "data/"+p)
        request=urllib.request.Request(url,headers={"User-Agent":"WorldFootballManager/1.0"})
        with urllib.request.urlopen(request,timeout=90) as r, target.open("wb") as f:
            f.write(r.read())
        downloaded+=1
    print(f"Downloaded {downloaded} Parquet files from OpenFootballBase; manifest entries={len(paths)}")
if __name__=="__main__": main()
