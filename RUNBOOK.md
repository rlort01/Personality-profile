# Work Style Profile — runbook

A DiSC-style work style assessment for Motion PMG. Original questions and write-ups (not Wiley DiSC content).
People get a private link by email, answer 24 "most like me / least like me" groups, and the results show up
on a private dashboard with communication tips and best-match suggestions (PM ↔ owner, employee ↔ boss, peers).

| Piece | Where |
|---|---|
| Site | `web/` — static pages on Vercel (team Motion PMG, project `work-style-profile`, root directory `web`). Live: https://work-style-profile-one.vercel.app. `dashboard.html` results, `take.html` the survey |
| Questions, scoring, style write-ups, pairing scores | `web/profile-data.js` (one file; also copied into the `survey` function) |
| Database and access rules | `supabase/migration.sql` (Supabase project personality-profile, id `szxonleqluejqfkesuwm`, us-east-2) |
| Server functions | `supabase/functions/`: `survey` (public, by link token), `login` (emails sign-in links), `admin-mail` (invites and access notices) |
| Email | Resend, from motionpmg.com |

## Who can see results
Only emails in the `team_access` table. Roles: owner (everything, manages access), editor (add people, send invites), viewer (read only).
There must always be at least one owner. Manage it on the dashboard's Access tab.

## Secrets (Supabase → Edge Functions → Secrets)
`RESEND_API_KEY`, `APP_URL` (site address, no trailing slash), optional `MAIL_FROM`, `MAIL_REPLY_TO`.

## Changing things
- Edit wording or pairing scores in `web/profile-data.js`. Don't change `ORDER` or item order after people have taken it: stored answers depend on it.
- Run `./sync.sh`, redeploy the `survey` function, then redeploy the site.
- Database rule tests: `test/rls_test.sql` against a scratch Postgres; `node test/parity.test.mjs` checks the server scoring matches the site.
