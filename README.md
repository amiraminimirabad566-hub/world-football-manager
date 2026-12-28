# World Football Manager 2026

A Persian, right-to-left football club management game for the 2026/27 career setting. It runs as a static website and stores each career locally in the browser.

## Play online

After the latest GitHub Actions deployment succeeds, open:

https://amiraminimirabad566-hub.github.io/world-football-manager/

## Run locally

Download the repository and open `index.html` in a modern browser. Keep `extras.js` in the same folder. Progress is stored in browser localStorage on that device and browser.

## Current gameplay

- Select from a growing directory of clubs in Europe, Asia, the Middle East, Africa and the Americas.
- Manage the squad, train players, set formations, mentality and pressing.
- Simulate matches and follow the league table and season calendar.
- Buy players in the sample transfer market.
- Manage training focus, player fitness, morale, injuries and contract renewals.
- Develop fictional youth prospects through the academy.
- Hire and dismiss coaching and scouting staff.
- Manage club finances, wages, sponsorship income and board objectives.
- Read club messages, follow the manager career record and win league titles.
- Save and continue a career in the same browser.
- Installable progressive web app (PWA) with a basic offline cache for repeat visits.

## Data accuracy and image rights

The game is a playable management simulation, not an official database or a fully verified 2026/27 football simulator. Player names and transfer-market prospects are sample/generated game data; club strengths and budgets are simplified gameplay values. It does not currently contain verified real-world 2026/27 squads, official club crests, or licensed real-player portraits. Real-world likenesses and official data should only be added from sources with appropriate permissions.

## Technical notes

- Static HTML, CSS and JavaScript; no build step or external framework required.
- `extras.js` contains the expanded career systems.
- `manifest.webmanifest`, `sw.js` and `icon.svg` provide the installable app shell and offline caching.
- GitHub Actions checks JavaScript syntax with `node --check extras.js` before publishing to GitHub Pages.
- Saves are local to the browser. They do not sync between devices or browsers.
