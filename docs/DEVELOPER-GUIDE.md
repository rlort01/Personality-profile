# Work Style Profile: developer guide

For a developer taking over. Written January 1, 2027. The [RUNBOOK](../RUNBOOK.md) covers roles, secrets and hosting.

## The short version

Static pages in `web/`, plus a Supabase database and three server functions. No framework and no build step.

```
cd web && python3 -m http.server 8000
node test/parity.test.mjs        # from the top folder: site scoring matches server scoring
```

The scoring test passed on a fresh copy on January 1, 2027.

## Files

| File | What is in it |
|---|---|
| `web/take.html` | The survey, opened from a private link |
| `web/dashboard.html` | Results, people and access |
| `web/profile-data.js` | Questions, scoring and all write-ups |
| `web/config.js` | Public database address and key |
| `supabase/migration.sql` | The whole database in one file |
| `supabase/functions/survey` | Saves answers. Public, checked by link token |
| `supabase/functions/login`, `admin-mail` | Sign-in links and invites |
| `sync.sh` | Copies shared code into each function and generates the server's scoring. Run before deploying functions |

## Making a change

1. Edit `web/profile-data.js` or the page.
2. Run `./sync.sh` and the scoring test.
3. Deploy changed functions with `supabase functions deploy <name> --project-ref <project id>`, keeping each one's current "Verify JWT"
   setting. A push does not deploy them.
4. Merge to `main` to publish the pages.

## Traps

- Never change `ORDER` or the order of questions. Saved answers depend on them.
- `supabase/functions/survey/score.js` is generated. Edit `web/profile-data.js` instead.
- This repository is public. Never commit keys, names or results.
