# Build checklist

Goal (handoff §1): a public site on Vercel tracking City Champions and City Commanders in NSE,
read by anyone, edited only by Ali. Priorities: dashboard → scouting/head-to-head → match
detail → players.

## Phase 0: Setup
- [x] Next.js 16 app (TypeScript, App Router, Tailwind 4, ESLint), Vitest
- [x] Create the Supabase project and link Vercel; add env vars (done by Ali, Sept 2026)
- [x] Fonts (Chakra Petch, IBM Plex Sans, IBM Plex Mono) and design tokens as CSS variables

## Phase 1: Data
- [x] Schema written up in docs/data-model.md, **including proposed changes to review**
- [x] Migration + RLS (public read, admin write, private notes). Tested on local Postgres 16 + PostgREST
- [x] Seed: season, teams, both rosters, **every** Div 2 and Swiss series (from NSE), sheet results
- [x] Apply the migrations and seed to the real Supabase project (scrims migration applied 2026-10-17)

## Phase 2: Engines (test first)
- [x] `nightPoints()`: handoff Week 3/4 fixtures, Champions 4-6-4-6, Chargers 7, every Div 2 team vs the sheet
- [x] Derived stats: series 6–7, games 25–30, Game 5s 4–2, 5.0/night, form, head-to-head
- [x] Scenarios with the pre-Week 6 table (reproduces the approved mockup)

## Phase 3: UI
- [x] Global chrome: header, nav, season selector, team switcher (keeps the page), phone tab row + menu
- [x] Dashboard: desktop and phone
- [x] Scouting: search, head-to-head, past games, their season, patterns, captain's notes (admin)
- [x] Matches: week tabs incl. Stage 1 and Playoffs, night path, series panel, game slots, scoreboards
- [x] Players: leaders, leaderboard (per game / totals), profile; placeholders until replays arrive
- [x] Full standings page (phone "Full standings" link, Swiss table with 55 teams)

## Phase 4: Admin and replays
- [x] Supabase Auth sign-in, `admins` gate (+ optional `ADMIN_EMAIL`), session refresh in `proxy.ts`
- [x] Night entry with live points preview
- [x] NSE week-page import (every team's series) with preview
- [x] Sheet CSV import (download or paste) with diff preview
- [x] ballchasing upload (sequential, 429 back-off, 409 = duplicate), polling, stat mapping, player linking
- [x] Roster management, platform IDs, upcoming night, new season
- [x] Scrims: admin page, Matches → SCRIMS tab, counted in player stats only (never points)
- [ ] Automate replays (BakkesMod is offline-only since Easy Anti-Cheat, 2026-04-28): a Demos-folder watcher that sends replays here, or pulling them from ballchasing by player ID. Notes in the private caprillix-stream-setup repo, docs/RL-TRACKER.md
- [ ] Try a real replay upload with Ali's `BALLCHASING_TOKEN` (tested against a fake ballchasing server)

## Phase 5: Ship
- [x] Responsive check at 390 / 768 / 1440 (no horizontal scroll); axe (WCAG 2 AA) clean on all public pages
- [x] Deploy to Vercel production: https://nse-rl-tracker.vercel.app (every merge to `main` deploys)
- [x] README, docs/setup.md, docs/points-engine.md, docs/data-model.md

## NSE Socials (added 7 Dec 2026)
- [x] Post maker in Admin → Socials: 15 formats, photos kept in the browser, PNG export in the browser (docs/socials.md)
- [ ] Ali: compare each format's export with the old local Chrome exports by eye; send any that differ

## Move to Cloudflare Workers (code ready 14 Dec 2026, not deployed)
- [x] OpenNext adapter, Edge middleware, Next 16.4.6, checked locally in the Workers runtime
- [ ] Ali: choose Workers Free or Paid ($5 a month); see the limits in docs/setup.md §4b
- [ ] Ali: deploy and check the workers.dev site (docs/setup.md §4b), then disconnect Vercel and update the README and the auto-merge rule

## Winter 26 finished (8 Dec 2026)
- [x] Season over for both teams, recorded in the README: Champions 21st in Division 1 (18 pts), lost the Playoff Group 3 Final 0–4 to UoBeatYoAh; Commanders 2nd in the Swiss (48 pts), no playoffs
- [ ] Ali: Admin → Overview → Update from NSE (Week 6 and any playoff matches the importer can reach), then Seasons → Mark finished for Winter 26 so the site says "Finished 21st" instead of "Currently 21st"
- [ ] Spring 27: when NSE announces it, Admin → Overview → create the season (tick "also mark Winter 26 finished") and follow docs/setup.md

## Winter 26 (added 21 Oct 2026)
- [x] Season created on the live site; rosters and two scrims entered
- [x] Import Week 1 / Stage 1 from NSE (the replay sorter fetches it; Champions finished 4–2 → Division 1, Commanders in Swiss Group 3)
- [x] Stage 1 qualification (4 wins of 6 rounds for Div 1, confirmed by Ali; a bye counts as a win): dashboard card with wins needed and the six rounds
- [x] Winter 26 league weeks: weekly points read from the "Points" round of NSE's week pages and stored as external night results; Division 1 / 2 ladders checked against every team; Swiss points are per pod (docs/points-engine.md)
- [x] Winter 26 standings order: latest week's points breaks ties (reproduces NSE's Division 1 order, Weeks 3–5); the Swiss table is flagged as missing Stage 1's starting points
- [x] Weeks 4–5 (10 and 17 Nov): fixtures in seed-data/nse, tests, Division 1 points taken from NSE (two pods), sheet parser tested on the Division 1 and Swiss tabs
- [ ] Ali: Admin → Overview → Update from NSE; paste the Division 1 and Swiss tabs of the Stage 2 sheet (Imports → Standings sheet); upload Week 4 and 5 replays (ballchasing's upload quota is about 10 a day)
- [ ] Check `src/lib/import/sheet.ts` against the new "Week N Rocket Standings" layout (groups, "Qualified for division 1", Swiss 10/8/6/4 points) before using the sheet import; the permanent sheet is linked in the README
- [x] Replay auto-sort: drop a whole night of replays, files are placed on series/games from their own headers (tested on 11 real Week 1 replays); fetches the night from NSE itself; lone/partial replays are placed from the lobby round and flagged as guesses
- [x] "Fetch results from NSE" / sorter auto-fetch works on the live site (used for Weeks 1 and 2)
- [x] Real replay uploads through Admin → Replays → Sort and upload a night (Champions Weeks 1–2, Commanders Week 1). ballchasing free quota is ~10 uploads / 24h: spread large batches over two days

- [x] Per-game scoreboards + "Watch in 3D" links on Matches; "Their players vs City" on Scouting; boost/speed/demos on player profiles
- [x] Extra-stats query works on the live database (boost/speed/demos show on player pages)
- [ ] Confirm "Watch in 3D" opens the viewer tab for a signed-in ballchasing user (signed-out visitors may only get the stats page)
- [ ] Commanders Week 2 (27 Oct) results/replays and a Commanders write-up; Champions' overtime shot split needs the raw 27 Oct replays (docs/analysis.md)
- [x] Stage 2: Winter 26 divisions imported from NSE's Points rounds; no single Division 1 or Swiss ladder (weeks 3–6, docs/points-engine.md)

## Open questions for Ali

Answered from NSE data during the build (please confirm):
- **Commanders' Swiss tournament** is `tournaments.nse.gg/tournaments/rocket-league-nse-spring-26`
  (Stage 1 on 3 & 10 Feb, then Weeks 3–6). Roster: Robin Ghigea, **Caprillix (leader)**, Nizar Omar, Ardi Halili.
- **Caprillix** leads both teams. Is that you? (Player pages are public right now.)
- **Division 1 ladder**: 10/7/6/4/3/0 in Week 3, then two pods from Week 4: upper 15/12/11/9/8, lower 6/5/3/2 (2 demoted). Confirmed from NSE's Points rounds.
- **Swiss ladder**: not a simple path ladder (2 wins scored 8 or 7, and so on), so Swiss points come
  from the sheet and Scenarios are hidden for Commanders. Do you know the Swiss rules? (Winter 26 sheet: Swiss groups start on 10 / 8 / 6 / 4 points.)
- **Week 3 bye**: modelled as a Round 3 series with no opponent (the recommended option). Week 6 had byes too.
- **Sheet anomalies**: Fake Warwick (Wk 4), Swansea (Wk 5) and Lincoln (Wk 6) lost Round 3 from 1–1 but
  got 6, not 4. NSE adjustments?

Still open:
1. **Tiebreak rules** for standings (the site keeps NSE's order and says "Tiebreak rules to confirm with NSE").
2. **Playoff series lengths** per round (the Last 16 was at least best-of-7; the site infers best-of from scores).
3. **Branding**: City Esports official colours and logo (gold `--accent` in `globals.css` is a placeholder).
4. **Replays**: who on each team is on PC and can supply `.replay` files?
5. **Champions' Swiss Stage 1** (3 & 10 Feb, including a 3–0 over Commanders): it's in the database but not
   shown on the Champions (Div 2) dashboard. Show it?
6. **Data model changes** in docs/data-model.md ("Changes from the handoff"), especially neutral series.
7. **Scraping NSE**: the admin has a one-click "Import from NSE" per week. Is that enough, or do you want it scheduled?
8. **Mid-season tier moves**: `team_seasons.tier` (which table a team is tracked in) can only be changed in SQL for now.

## Nice-to-haves (not started)
- Cache public pages (e.g. `revalidate` + `revalidateTag` on admin writes) if traffic grows
- ballchasing groups per series
- Replay insights in scouting (top scorer vs City, shots, saves)
