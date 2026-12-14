# Setup: Supabase, hosting, admin, ballchasing

The site works without any of this (read-only, bundled Spring 26 data). Follow these steps
to get the live database and the admin area.

## 1. Create the Supabase project

1. supabase.com → New project. Any region near the UK (e.g. `eu-west-2`).
2. **SQL Editor** → paste each file in `supabase/migrations/` in name order → Run
   (`…_init.sql`, then the later ones such as `…_scrims.sql`).
   (Or with the Supabase CLI: `supabase link` then `supabase db push`.)
3. Load Spring 26: run `supabase/seed.sql` the same way. It is ~250 KB; if the editor
   struggles, use psql with the connection string from Project Settings → Database:
   ```bash
   psql "$DATABASE_URL" -f supabase/seed.sql
   ```

## 2. Create the admin account

1. **Authentication → Users → Add user**: Ali's email + a password (tick *Auto confirm*).
2. **Authentication → Providers → Email**: turn **off** "Allow new users to sign up", so
   nobody else can create an account.
3. SQL Editor:
   ```sql
   insert into admins (user_id, email)
   select id, email from auth.users where email = 'ali@example.com';
   ```
   Only rows in `admins` can write (RLS). There is deliberately no way to add admins from the site.

## 3. Environment variables (the host's settings, and `.env.local` for development)

| Name | Where from | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | same page ("anon" / "publishable" key) | `NEXT_PUBLIC_SUPABASE_ANON_KEY` also works |
| `BALLCHASING_TOKEN` | ballchasing.com → Upload tab → API token | server only |
| `BALLCHASING_VISIBILITY` | optional: `public` / `unlisted` / `private` (case, spaces and quotes are ignored; anything else, or empty, means `unlisted`) | default `unlisted`. The site's "Watch in 3D" links need `unlisted` or `public` (not `private`). Only affects new uploads; redeploy after changing on Vercel |
| `ADMIN_EMAIL` | optional | extra gate: only this email can use `/admin` |

No service-role key is needed: admin writes run as the signed-in admin and RLS checks them,
so there is no all-powerful key sitting on the server.

## 4. Deploy to Vercel (where the site runs today)

1. vercel.com → Add New → Project → import `AliBars19/nse-rl-tracker`. Framework: Next.js (auto).
2. Add the environment variables above (Production + Preview).
3. Deploy. `/` is the season picker.

## 4b. Deploy to Cloudflare Workers (prepared, not done yet)

The repo builds for Workers with `@opennextjs/cloudflare` (`wrangler.jsonc`, `open-next.config.ts`).
`npm run preview` builds and runs it locally; `npm run deploy` builds and publishes it.

**Where each variable goes**

| Name | When it is read | Where to put it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | at **build** time (written into the code) | `.env.production.local` on the building machine, or build variables in Workers Builds |
| `BALLCHASING_TOKEN`, `BALLCHASING_VISIBILITY`, `ADMIN_EMAIL` | at **run** time | `npx wrangler secret put NAME` |

**Never deploy from a checkout that has secrets in a `.env*` file.** The OpenNext build copies every
value from every `.env*` mode file (`.env`, `.env.local`, and the `production`, `development` and `test`
variants with and without `.local`) into the Worker.
Deploy from a fresh clone whose only env file is `.env.production.local` with the two public values.
(`vercel env pull` leaves a `VERCEL_OIDC_TOKEN` in `.env.local`; that would be copied too.)
For `npm run preview`, server-only values go in `.dev.vars` (ignored by git).

**Steps**

1. `npx wrangler login`
2. Fresh clone, `npm ci`, write `.env.production.local`, then `npm run deploy`.
3. `npx wrangler secret put BALLCHASING_TOKEN`, then the same for `ADMIN_EMAIL` and, if wanted, `BALLCHASING_VISIBILITY`.
4. On the new `*.workers.dev` address: open both teams' pages, check `/admin` sends you to sign in, sign in,
   open Admin → Socials and export a post, upload one replay, run one import.
5. Watch `npx wrangler tail` or the dashboard's CPU time while doing that.
6. When happy: add a custom domain if wanted, disconnect the Vercel Git integration, and update the
   README's live-site line and the auto-merge rule (CLAUDE.md, docs/lessons.md), which names the Vercel check.

**Plan limits (Cloudflare docs, Dec 2026).** Workers Free allows 10 ms CPU and 50 subrequests per
request; Workers Paid is $5 a month and allows 30 s CPU (default) and 10,000 subrequests. On Free,
expect these to fail:

- **Admin → Overview → Update from NSE**, and the replay sorter's automatic NSE fetch: they load the
  season at least three times at about 16 Supabase calls each, which with the page fetches and writes
  is over 50. Importing one page at a time (Admin → Imports) makes far fewer calls.
- **Replay upload** is near the CPU limit: parsing a 2 MB upload alone took about 9.5 ms in local tests.

Public pages made 13 to 16 Supabase calls and used about 3 to 4 ms CPU each in local tests (warm,
on a desktop CPU, with a small test database, so treat it as a rough guide). The season picker `/` is the
exception: it loads every season, about 3 calls plus 10 per season (23 today with 2 seasons), so on Free it
would pass 50 at 5 seasons.

## 5. Weekly routine (during a season)

1. **Before the night**: Admin → *Upcoming* → set the week and Round 1 opponent (from the NSE
   draw). The dashboard's Scenarios switch to a live preview.
2. **After the night**, either:
   - Admin → *Imports* → **NSE matches** → page `week-N` → Fetch & preview → Import
     (brings in every team's series, so scouting stays rich), or
   - Admin → *Nights* → type City's three results (live points preview).
3. Admin → *Imports* → **Standings sheet** → Fetch & preview → Apply (other teams' points).
4. Admin → *Replays* → **Sort and upload a night**: drop all the night's `.replay` files (both teams, any
   order). If the night's results are not in the site yet they are fetched from NSE automatically. Check the table
   (team, series, game number, colour; "guess" rows need a look), then **Upload**. Link any unmatched in-game names to
   roster players once on the *Link players* card; after that they match automatically. (*Upload to one series* is the manual fallback.)
5. Admin → *Upcoming* → set next week (or Clear when the league ends).
6. **Scrims** (any day): Admin → *Scrims* → add the date and opponent (score optional), then
   upload its replays on *Replays* (the scrims are listed under each team). They count for
   player stats only, never points.

## Replays

ballchasing limits uploads per account: a free account defaults to about **10 per rolling 24 hours** (raise it to 20 under ballchasing → profile →
Upload Quota → Settings; the weekly cap is 70). A night with both teams can exceed that, so upload across two days if needed.

Replay files only exist on **PC**: console players cannot export `.replay` files, so someone
on PC on each team needs to save them (BakkesMod can auto-upload). Uploads go through our
server one file at a time (Vercel caps request bodies at ~4.5 MB, Cloudflare at 100 MB on Free; replays are ~1–2 MB),
then the page polls ballchasing until the replay is parsed. A 409 "duplicate" from
ballchasing is treated as success.

## New season

Admin → Overview → **New season**: name, slug, each team's starting tier and NSE tournament
slug. Rosters are copied over, and (by default) the old current season is marked finished. The **Seasons** list on the Overview lets you mark any season finished / in progress or make it current. Then add a ruleset for the new season in
`src/lib/engine/rulesets.ts` if the ladders changed (otherwise the latest known one is reused
and marked "derived"), and check the sheet column layout in `src/lib/import/sheet.ts`.
