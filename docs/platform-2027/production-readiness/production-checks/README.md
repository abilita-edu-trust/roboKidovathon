# Read-only production checks (to run once Supabase service is restored)

Prepared 23 December 2026, while the project still answers **HTTP 402**. **Nothing here has been run on production.**

These checks only read. They change no data, settings, content or subscription. They confirm four things before any release step:
- the saved Site CMS content;
- the registration settings;
- that the production schema still matches what the release expects;
- that the season-closure migration (B1) would apply cleanly.

Run them in this order, once service is back:

| # | What | Who | Where | Writes anything? |
|---|---|---|---|---|
| 1 | `rest-checks.mjs`: service, sites, registration settings, saved content export, public lists, built-in files | Anyone, with the public anon key | A terminal (Node 18+) | No. GET requests only. PostgREST runs each GET in a read-only transaction. |
| 2 | `readonly-checks.sql` Q1–Q6: schema compatibility, B1 anchors, settings, InnoHack switches, saved content, migration history | The Supabase owner, or we with approval | Supabase → SQL Editor, one query at a time | No. Plain `SELECT`s. |
| 3 | `../cms-update/apply.ts` and `verify.ts` on the export from step 1 | Us | A terminal, local worktrees | No. Local files only. |

Then report the results. **Merging, `supabase db push`, the season SQL and any Site CMS save each wait for their own approval.**

## 1. REST checks (anon key, GET only)

```sh
cd docs/platform-2027/production-readiness/production-checks
SUPABASE_URL=https://qixtptnyiojeoehtzmal.supabase.co SUPABASE_ANON_KEY=<anon key> node rest-checks.mjs <out-dir outside the repo>
```

| Exit code | Meaning |
|---|---|
| `0` | Everything as expected |
| `1` | A `FAIL` line needs a look |
| `2` | Still 402: stop, nothing else to do yet |

It checks:

| Area | Check | Expected now |
|---|---|---|
| Service | `fut_inno_cities` answers | 200 |
| Site CMS (C2, D2) | `vfi` and `riga` addresses in `fut_inno_sites` | `https://vfi.iniac.se`, `https://riga.iniac.se`. The Site CMS reads `/cms/builtin/<site>.json` there. |
| Season closure (B1) | Every site's city has `registrations_open = true` | true for vfi, ibk (both Västerås), esk, vxo, riga: the migration header's pre-apply check |
| Season closure (B1) | Closure columns and `fut_inno_city_status` | "not applied" until #107 is approved. The sites treat a missing status as open. "PARTLY" fails. |
| Registration settings | Västerås and Riga: active, launched, programmes | Reported |
| Site CMS (C2, D2) | Saved vfi and Riga content | Exported to `<out-dir>/vfi.saved.json` and `riga.saved.json`. The version is compared with the one the update was prepared from (vfi 13, Riga 6). |
| Site CMS (D2) | Are the three new sections saved yet? | "not applied yet" |
| Other sites | IBK, esk, vxo saved versions | Reported, so they can be compared after the release: they must not change |
| Privacy | Fields of the public idea list | Only reviewed public text, image and school |
| Results (D1) | Published results for Västerås and Riga | Reported. The winners link stays hidden until results are published. |
| Site CMS (C1) | `https://vfi.iniac.se/cms/builtin/vfi.json`, `https://riga.iniac.se/cms/builtin/riga.json` | "not published yet" until #38 is deployed. Afterwards JSON with `Access-Control-Allow-Origin: *`. |

The script writes `<out-dir>/rest-checks.json` with every result. It never prints or saves the key.

## 2. SQL Editor checks

Open `readonly-checks.sql` and run each query on its own: select it, then **Run**.

| Query | Shows | Look for |
|---|---|---|
| Q1 | One row per compatibility check, with `ok` | Every `ok` is true. **An anchor that says "CHANGED" means the B1 migration would stop there.** It must be updated before #107 is merged. |
| Q2 | Every city: launched, closure settings (null until B1), programmes, sites | Västerås and Riga launched; nothing unexpected switched off |
| Q3 | The Kid and Young InnoHack switches | As the organisers expect after the 2026 season |
| Q4 | Every site's saved content: version, sections, last save | vfi and Riga as in step 1. Note the IBK, esk and vxo versions. |
| Q5 | Migrations on main that production hasn't recorded | No rows |
| Q6 | Migrations production has recorded that aren't on main | No rows. If any appear (for example from an open PR), they are compared with the release before anything is merged. |

## 3. Rerun the Site CMS update on the export

```sh
cd <SkillSkolan, fut-inno/site-cms-section-tools>  && npx vite-node <this folder>/../cms-update/apply.ts <out-dir> <roboKidovathon fi-2027/vfi-riga>/public/cms/builtin <out-dir>/update
cd <roboKidovathon, fi-2027/vfi-riga>               && npx vite-node <this folder>/../cms-update/verify.ts <out-dir> <out-dir>/update <out-dir>/update/verify.json
```

- If the production versions are still vfi 13 and Riga 6, the output is identical to `../cms-update/out/`. This was tested with the export from the local copy.
- If someone has saved since, the new `vfi.md` and `riga.md` replace the prepared ones and are reviewed again before anyone saves.
- `apply.ts` stops with "Not decided" for a part that `actions.json` doesn't cover.

## Tested on a local copy, not on production

`test-on-replay.mjs` runs both checks on the database rebuilt from the migrations, in three states:
- **402:** the script stops with exit code 2;
- **before:** main as it is;
- **after:** main plus the season-closure migration, and the websites serving `/cms/builtin`.

Its REST stand-in answers each GET as the anon role in a READ ONLY transaction, and every SQL query also runs read-only. A check that tried to write would therefore fail.

Result: **all pass** ([test-on-replay.result.txt](test-on-replay.result.txt)).
- The export fed into `apply.ts` gives byte-identical `vfi` and `riga` updates.
- `verify.ts` passes 17/17.

```sh
node test-on-replay.mjs <SkillSkolan main> <SkillSkolan fut-inno/close-completed-season> <roboKidovathon fi-2027/vfi-riga> <out-dir>
```

It uses `../../step-1/db-test/chain.mjs`; run `npm install` in `../../step-1/db-test` first.

The local copy has no published ideas and no published results, so on production those lines will show real counts.
