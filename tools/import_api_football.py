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

    for league in leagues:
        lid = league.get("id")
        if lid:
            league["logo"] = league.get("logo") or f"https://media.api-sports.io/football/leagues/{lid}.png"
        country = league.get("country") or ""
        if country in FLAGS:
            league["flag"] = league.get("flag") or f"https://media.api-sports.io/football/flags/{FLAGS[country]}.svg"

    api = Api(key)
    available = api.available_today()
    errors = []
    imported = 0
    laliga_players_imported = 0
    laliga_teams_processed = 0
    stamp = datetime.now(timezone.utc).isoformat()

    # Rebuild the actual 2026/27 La Liga participant list from API-Football.
    # The /teams endpoint supplies the season's clubs; /players/squads supplies
    # each club's current registered players. Both endpoints are documented by
    # API-Football. Never relabel an older roster as 2026/27.
    if available >= 1:
        try:
            team_response = api.get("teams", {"league": "140", "season": "2026"})
            if len(team_response) != 20:
                raise RuntimeError(
                    f"Expected 20 La Liga teams for 2026/27, API returned {len(team_response)}; "
                    "kept the existing league data unchanged."
                )

            old_laliga_ids = {
                str(c.get("id")) for c in clubs if str(c.get("league_id")) == "140"
            }
            references = next(
                (x for x in data.get("league_references", [])
                 if str(x.get("fotmob_id")) == "140" or str(x.get("name", "")).lower() == "la liga"),
                {}
            )
            reference_teams = references.get("teams") or []
            reference_by_name = {norm(t.get("name")): t for t in reference_teams if t.get("name")}

            new_laliga = []
            for item in team_response:
                team = item.get("team") or {}
                venue = item.get("venue") or {}
                team_id = team.get("id")
                team_name = team.get("name")
                if not team_id or not team_name:
                    continue
                existing = next((c for c in clubs if str(c.get("id")) == str(team_id)), {})
                reference = reference_by_name.get(norm(team_name), {})
                club = dict(existing)
                club.update({
                    "id": team_id,
                    "name": team_name,
                    "country": team.get("country") or "Spain",
                    "league": "La Liga",
                    "league_id": 140,
                    "season": "2026/27",
                    "logo": team.get("logo") or f"https://media.api-sports.io/football/teams/{team_id}.png",
                    "venue": venue.get("name") or club.get("venue") or "",
                    "city": venue.get("city") or club.get("city") or "",
                    "capacity": venue.get("capacity") or club.get("capacity"),
                    "source": "API-Football",
                })
                if reference.get("fotmob_id"):
                    club["fotmob_id"] = reference["fotmob_id"]
                if reference.get("squad_url"):
                    club["reference_url"] = reference["squad_url"]
                new_laliga.append(club)

            if len(new_laliga) != 20:
                raise RuntimeError(
                    f"Only {len(new_laliga)} valid La Liga team records were returned; "
                    "kept the existing league data unchanged."
                )

            new_ids = {str(c["id"]) for c in new_laliga}
            old_by_id = {str(c.get("id")): c for c in clubs if str(c.get("league_id")) == "140"}

            # Keep only already-imported 2026/27 API-Football squads. Remove
            # old-season and placeholder rows so the game cannot show them as current.
            current_squads_by_id = {}
            for team_id in new_ids:
                old_club = old_by_id.get(team_id) or {}
                old_rows = [s for s in squads if str(s.get("team_id")) == team_id]
                is_current = (
                    old_club.get("squad_season") == "2026/27"
                    and bool(old_rows)
                    and all(
                        s.get("source") == "API-Football"
                        and s.get("season") == "2026/27"
                        for s in old_rows
                    )
                )
                if is_current:
                    current_squads_by_id[team_id] = old_rows

            squads = [
                s for s in squads
                if str(s.get("team_id")) not in old_laliga_ids
                and str(s.get("team_id")) not in new_ids
            ]
            for rows in current_squads_by_id.values():
                squads.extend(rows)

            for club in new_laliga:
                team_id = str(club["id"])
                if team_id in current_squads_by_id:
                    old_club = old_by_id.get(team_id) or {}
                    club["squad_source"] = "API-Football"
                    club["squad_season"] = "2026/27"
                    club["squad_updated_at"] = old_club.get("squad_updated_at") or stamp
                else:
                    club.pop("squad_updated_at", None)
                    club.pop("squad_season", None)
                    club["squad_source"] = "API-Football"

            clubs = [c for c in clubs if str(c.get("league_id")) != "140"] + new_laliga

            for league in leagues:
                if str(league.get("id")) == "140":
                    league["teams"] = 20
                    league["season"] = "2026/27"
                    league["reference_source"] = "API-Football"
                    league["reference_season"] = "2026/27"

            # The team-list request used one API call. Continue importing only
            # clubs that still need a current squad; completed clubs are skipped
            # on the next daily run.
            remaining_calls = max(0, available - 1)
            pending = [
                c for c in new_laliga
                if str(c.get("id")) not in current_squads_by_id
            ]
            for club in pending[:remaining_calls]:
                try:
                    groups = api.get("players/squads", {"team": str(club["id"])})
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
                                "season": "2026/27",
                                "source": "API-Football"
                            })
                    if not fresh:
                        errors.append("No current squad returned: " + str(club.get("name")))
                        continue
                    squads.extend(fresh)
                    club["squad_source"] = "API-Football"
                    club["squad_season"] = "2026/27"
                    club["squad_updated_at"] = stamp
                    laliga_teams_processed += 1
                    laliga_players_imported += len(fresh)
                    imported += len(fresh)
                    print(f"OK La Liga {club.get('name')}: {len(fresh)} players")
                except Exception as exc:
                    errors.append(f"La Liga {club.get('name')}: {str(exc)[:180]}")
                    print(f"ERROR La Liga {club.get('name')}: {str(exc)[:180]}")

            if references:
                references["team_reference_status"] = "2026/27 teams resolved from API-Football; current squads imported incrementally."
                references["teams"] = [
                    {
                        "name": c.get("name"),
                        "team_id": c.get("id"),
                        "squad_season": c.get("squad_season") or "pending",
                        "source": "API-Football",
                        **({"fotmob_id": c["fotmob_id"]} if c.get("fotmob_id") else {}),
                        **({"squad_url": c["reference_url"]} if c.get("reference_url") else {})
                    }
                    for c in new_laliga
                ]
        except Exception as exc:
            errors.append("La Liga 2026/27 refresh: " + str(exc)[:220])
            print("ERROR La Liga 2026/27:", str(exc)[:220])
    else:
        errors.append("La Liga 2026/27 refresh deferred: no API requests available today.")

    # Refresh other saved clubs after La Liga has priority.
    grouped = {}
    for row in squads:
        grouped.setdefault(str(row.get("team_id") or ""), []).append(row)

    def priority(club):
        tid = str(club.get("id") or "")
        rows = grouped.get(tid, [])
        if not tid.isdigit():
            return 3
        if str(club.get("league_id")) == "140":
            return 3
        if rows and all(x.get("source") == "Premier League Official" for x in rows) and not club.get("squad_updated_at"):
            return 1
        if not rows:
            return 2
        return 3

    targets = [c for c in clubs if c.get("id") and priority(c) < 3]
    targets.sort(key=lambda c: (priority(c), str(c.get("league") or ""), str(c.get("name") or "")))
    used_after_status = max(0, api.calls - 1)
    leftover = max(0, available - used_after_status)
    batch = targets[:leftover]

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
            squads = [x for x in squads if str(x.get("team_id") or "") != tid]
            squads.extend(fresh)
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

    laliga_clubs = [c for c in clubs if str(c.get("league_id")) == "140"]
    laliga_remaining = sum(1 for c in laliga_clubs if c.get("squad_season") != "2026/27")
    data["clubs"] = clubs
    data["squads"] = squads
    data["leagues"] = leagues
    data["squad_refresh"] = {
        "updated_at": stamp,
        "teams_processed": api.calls,
        "players_imported": imported,
        "teams_remaining": sum(1 for c in clubs if priority(c) < 2),
        "laliga_season": "2026/27",
        "laliga_teams_total": len(laliga_clubs),
        "laliga_teams_processed_this_run": laliga_teams_processed,
        "laliga_players_imported_this_run": laliga_players_imported,
        "laliga_teams_remaining": laliga_remaining,
        "batch_size": available,
        "errors": errors
    }
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(
        f"Processed {api.calls} API calls; imported {imported} player rows; "
        f"La Liga 2026/27 squads remaining: {laliga_remaining}."
    )


if __name__ == "__main__":
    main()
