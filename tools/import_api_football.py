#!/usr/bin/env python3
"""Incrementally enrich every saved club with its current API-Football squad."""
import json, os, sys, time, urllib.parse, urllib.request
from datetime import datetime, timezone
from pathlib import Path

BASE = "https://v3.football.api-sports.io"
BATCH_SIZE = int(os.environ.get("SQUAD_BATCH_SIZE", "90"))
DELAY = 6.3
FLAGS = {
    "England":"gb-eng","Spain":"es","Germany":"de","Italy":"it","France":"fr",
    "Portugal":"pt","Netherlands":"nl","Saudi Arabia":"sa","Qatar":"qa",
    "Japan":"jp","South Korea":"kr","Brazil":"br","Argentina":"ar","USA":"us",
    "South Africa":"za","Iran":"ir"
}

def norm(value):
    return "".join(ch.lower() for ch in str(value or "") if ch.isalnum())

class Api:
    def __init__(self, key):
        self.key, self.calls, self.last_call = key, 0, 0.0
    def get(self, path, params):
        if self.calls >= BATCH_SIZE:
            raise RuntimeError("Daily squad batch limit reached.")
        url = BASE + "/" + path + "?" + urllib.parse.urlencode(params)
        for attempt in range(2):
            wait = DELAY - (time.monotonic() - self.last_call)
            if wait > 0: time.sleep(wait)
            req = urllib.request.Request(url, headers={
                "x-apisports-key": self.key,
                "User-Agent": "WorldFootballManager/1.0"
            })
            self.calls += 1
            with urllib.request.urlopen(req, timeout=40) as response:
                payload = json.loads(response.read().decode("utf-8"))
            self.last_call = time.monotonic()
            errors = payload.get("errors") or {}
            if errors:
                if "rateLimit" in str(errors) and attempt == 0:
                    time.sleep(65)
                    continue
                raise RuntimeError(str(errors))
            return payload.get("response") or []
        raise RuntimeError("API rate limit persisted.")

    def available_today(self):
        # Read the account's live daily quota so retries/older runs cannot
        # push the free plan over its request limit.
        try:
            status = self.get("status", {})
            if isinstance(status, list):
                status = status[0] if status else {}
            requests = (status or {}).get("requests") or {}
            current = int(requests.get("current", 0))
            daily_limit = int(requests.get("limit_day", BATCH_SIZE))
            remaining = max(0, daily_limit - current - 1)
            return min(max(0, BATCH_SIZE - self.calls), remaining)
        except Exception as exc:
            print("Could not read API quota; using a small safe batch:", str(exc)[:140])
            return min(5, max(0, BATCH_SIZE - self.calls))

def main():
    key = os.environ.get("API_FOOTBALL_KEY", "").strip()
    if not key:
        raise SystemExit("Missing API_FOOTBALL_KEY secret.")
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "data/football-data.json")
    if not path.exists():
        raise SystemExit("Existing football database is required.")
    data = json.loads(path.read_text(encoding="utf-8"))
    clubs = data.get("clubs") or []
    squads = data.get("squads") or []
    leagues = data.get("leagues") or []
    if not clubs:
        raise SystemExit("No saved clubs found; refusing to replace the database.")

    # API-Football serves competition crests from stable public image URLs.
    for league in leagues:
        lid = league.get("id")
        if lid:
            league["logo"] = league.get("logo") or f"https://media.api-sports.io/football/leagues/{lid}.png"
        country = league.get("country") or ""
        if country in FLAGS:
            league["flag"] = league.get("flag") or f"https://media.api-sports.io/flags/{FLAGS[country]}.svg"

    grouped = {}
    for row in squads:
        grouped.setdefault(str(row.get("team_id") or ""), []).append(row)

    # Prioritize the user's requested La Liga roster import, then enrich the
    # official Premier League registrations, then fill other uncovered clubs.
    # A successful refresh stamps squad_updated_at so the same club is not
    # requested again on every daily run.
    def priority(club):
        tid = str(club.get("id") or "")
        rows = grouped.get(tid, [])
        numeric_id = tid.isdigit()
        if not numeric_id:
            return 3  # FotMob-only/reference IDs are not API-Football team IDs.
        if str(club.get("league_id")) == "140" and not club.get("squad_updated_at"):
            return 0
        if rows and all(x.get("source") == "Premier League Official" for x in rows) and not club.get("squad_updated_at"):
            return 1
        if not rows:
            return 2
        return 3

    targets = [c for c in clubs if c.get("id") and priority(c) < 3]
    targets.sort(key=lambda c: (priority(c), str(c.get("league") or ""), str(c.get("name") or "")))
    api = Api(key)
    batch_limit = api.available_today()
    batch = targets[:batch_limit]
    print(f"API-Football daily quota allows {batch_limit} squad requests in this run; {len(targets)} clubs remain.")
    errors = []
    imported = 0
    stamp = datetime.now(timezone.utc).isoformat()

    for club in batch:
        tid = str(club["id"])
        try:
            groups = api.get("players/squads", {"team": tid})
            fresh = []
            for group in groups:
                team = group.get("team") or {}
                for player in group.get("players") or []:
                    fresh.append({
                        "team_id": club["id"],
                        "club": club.get("name") or team.get("name") or "",
                        "player_id": player.get("id"),
                        "name": player.get("name") or "",
                        "position": player.get("position") or "Unknown",
                        "age": player.get("age"),
                        "number": player.get("number"),
                        "photo": player.get("photo") or "",
                        "season": "ترکیب فعلی",
                        "source": "API-Football"
                    })
            if not fresh:
                errors.append("No current squad returned: " + str(club.get("name")))
                continue

            old_rows = grouped.get(tid, [])
            official = [x for x in old_rows if x.get("source") == "Premier League Official"]
            api_rows = [x for x in old_rows if x.get("source") != "Premier League Official"]
            # Keep official PL registrations when API omits a player, but enrich
            # matching names with verified API metadata.
            by_name = {norm(x.get("name")): x for x in fresh if norm(x.get("name"))}
            for old in official:
                match = by_name.get(norm(old.get("name")))
                if match:
                    if not match.get("number"):
                        match["number"] = old.get("number")
                    if not match.get("name") or len(str(old.get("name") or "")) > len(str(match.get("name") or "")):
                        match["name"] = old.get("name")
            squads = [x for x in squads if str(x.get("team_id") or "") != tid]
            squads.extend(fresh)
            # Official-only entries absent from the current API response remain visible.
            fresh_names = {norm(x.get("name")) for x in fresh}
            squads.extend(x for x in official if norm(x.get("name")) not in fresh_names)
            grouped[tid] = fresh + [x for x in official if norm(x.get("name")) not in fresh_names]
            club["squad_source"] = "API-Football"
            club["squad_updated_at"] = stamp
            imported += len(fresh)
            print(f"OK {club.get('name')}: {len(fresh)} players")
        except Exception as exc:
            errors.append(f"{club.get('name')}: {str(exc)[:180]}")
            print(f"ERROR {club.get('name')}: {str(exc)[:180]}")

    data["squads"] = squads
    data["leagues"] = leagues
    data["squad_refresh"] = {
        "updated_at": stamp,
        "teams_processed": api.calls,
        "players_imported": imported,
        "teams_remaining": sum(1 for c in clubs if priority(c) < 2),
        "batch_size": batch_limit,
        "errors": errors
    }
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Processed {api.calls} clubs; imported {imported} current player rows; {data['squad_refresh']['teams_remaining']} teams still need a squad refresh.")
    if not batch:
        print("No API requests available today; remaining clubs will continue on the next scheduled run.")

if __name__ == "__main__":
    main()
