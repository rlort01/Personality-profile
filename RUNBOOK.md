# Work Style Profile — runbook

A DiSC-style work style assessment for Motion PMG. Original questions and write-ups (not Wiley DiSC content).
People get a private link by email, answer 24 "most like me / least like me" groups, and the results show up
on a private dashboard with communication tips and best-match suggestions (PM ↔ owner, employee ↔ boss, peers).

> **Status, 2026-12-22:** the site and the Supabase project below could not be reached, and neither was listed in the
> Motion PMG Vercel team or Supabase organization. Confirm where they live, or set up new ones, before sending invites.
> For a new Supabase project, update `web/config.js`, run the migration, add the first owner to `team_access`, deploy the functions and set the secrets.

| Piece | Where |
|---|---|
| Site | `web/` — static pages on Vercel (team Motion PMG, project `work-style-profile`, root directory `web`). Live: https://work-style-profile-one.vercel.app. `dashboard.html` results, `take.html` the survey |
| Questions, scoring, style write-ups, pairing scores | `web/profile-data.js` (`sync.sh` generates the server's scoring copy, `supabase/functions/survey/score.js`, from it) |
| "Add a list" parsing | `web/import-list.js` |
| Database and access rules | `supabase/migration.sql` (Supabase project personality-profile, id `szxonleqluejqfkesuwm`, us-east-2) |
| Server functions | `supabase/functions/`: `survey` (public, by link token), `login` (emails sign-in links), `admin-mail` (invites and access notices) |
| Email | Resend, from motionpmg.com |

## Who can see results
Only emails in the `team_access` table. Roles: owner (everything, manages access), editor (add people, send invites), viewer (read only).
The dashboard shows private survey links only to owners and editors. The database still lets a viewer read them, so treat viewers as trusted.
Results are written only by the `survey` function. Owners and editors can clear them ("Let them retake") but not edit them (`guard_results` in the migration).
There must always be at least one owner. Manage it on the dashboard's Access tab.

## Secrets (Supabase → Edge Functions → Secrets)
`RESEND_API_KEY`, `APP_URL` (site address, no trailing slash), optional `MAIL_FROM`, `MAIL_REPLY_TO`.

## Changing things
- Edit wording or pairing scores in `web/profile-data.js`. Don't change `ORDER` or item order after people have taken it: stored answers depend on it.
- After changing `web/profile-data.js` or `_shared/mail.ts`, run `./sync.sh`. Never edit `score.js` or the per-function `mail.ts` copies by hand.

## Putting changes live
Nothing in this repository deploys by itself as far as we know, so merging may not change the live site. After merging:
1. Database: run `supabase/migration.sql` in the Supabase SQL editor. It is safe to run again on the live database.
2. Functions: redeploy any whose folder changed (`survey`, `login`, `admin-mail`). A `mail.ts` change means all three.
3. Site: redeploy `web/` on Vercel.

## Tests
- `node test/parity.test.mjs`: server scoring matches the site.
- `node test/import-list.test.mjs`: "Add a list" parsing.
- `psql -d scratch -f test/rls_test.sql`: database rules, on an empty scratch Postgres, never the live one. ERROR lines are expected; every named check should print `t`.

## Troubleshooting
- "Sent 18 of 20": the ones that failed stay selected. Check their addresses, then send again. Resend's send-rate limit is retried automatically.
- "Can't load the dashboard": the database didn't answer. "No access" means the email isn't on the Access list.
- Sign-in links work once and last one hour.
