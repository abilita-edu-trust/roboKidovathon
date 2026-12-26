# vfi.iniac.se and riga.iniac.se: go-live checklist

The one checklist for launching vfi.iniac.se and riga.iniac.se, as of **26 December 2026**. It replaces the earlier release checklist.

**Development freeze**
- No further features, redesigns, regional websites or architecture changes for this release.
- Only the eight pull requests below, the Site CMS content update, and fixes to problems found while checking them.

**State today**
- All eight PRs are **drafts**. Nothing is merged or deployed.
- No production SQL has been run. No production Site CMS content has been changed. The subscription is unchanged.
- Supabase is **back** (26 December). The read-only checks that need no login have been run: [production-checks/RESULTS-2026-12-26.md](production-checks/RESULTS-2026-12-26.md).

**Every step marked 🔒 waits for its own approval:** each merge, `supabase db push`, the season SQL, and each Site CMS save.

Part A is mandatory for launch. Part B is optional and doesn't hold the launch.

---

## The eight pull requests

| Step | PR | Branch → base | What it does | Deploys on merge | CI now |
|---|---|---|---|---|---|
| B1 | [abilita-edu-trust/iniac#107](https://github.com/abilita-edu-trust/iniac/pull/107) | `fut-inno/close-completed-season` → `main` | Season closure, database: one migration (per-city switches; changes nothing on its own), the season SQL and its rollback. SQL files only. | Admin Panel (no app change). The migration needs `supabase db push`. | Pass, except Dependency audit (red on `main` since 7 Dec) |
| B2 | [abilita-edu-trust/roboKidovathon#37](https://github.com/abilita-edu-trust/roboKidovathon/pull/37) | `close-completed-season` → `main` | Season closure, websites: closed forms and votes show as closed | vfi, esk, vxo, riga, indiskbarnklubb.se | Pass |
| C1 | [abilita-edu-trust/roboKidovathon#38](https://github.com/abilita-edu-trust/roboKidovathon/pull/38) | `fi-2027/cms-builtin-sections` → `close-completed-season` (**stacked**) | Each site publishes its built-in sections at `/cms/builtin/<site>.json`. No visible change. 10 files. | Same sites | None yet: needs retargeting (A5) |
| D1 | [abilita-edu-trust/roboKidovathon#39](https://github.com/abilita-edu-trust/roboKidovathon/pull/39) | `fi-2027/vfi-riga` → `fi-2027/cms-builtin-sections` (**stacked**) | vfi and Riga 2027 built-in content: Riga 2027, the 2026 season in Sweden, opportunities, events, enquiry routes. 34 files. | Same sites | None yet: needs retargeting (A5) |
| C2 | [abilita-edu-trust/iniac#108](https://github.com/abilita-edu-trust/iniac/pull/108) | `fut-inno/site-cms-section-tools` → `main` | Site CMS: meaningful section names, add missing built-in sections, reset one section. No migration. | Admin Panel | Pass, except Dependency audit (as `main`) |
| S1 | [abilita-edu-trust/iniac#109](https://github.com/abilita-edu-trust/iniac/pull/109) | `security/cross-spawn-audit` → `main` | `cross-spawn` 7.0.6 → 7.1.2 (lockfile only) | Admin Panel (no behaviour change) | Pass, except Dependency audit (`vite`, fixed by S2) |
| S2 | [abilita-edu-trust/iniac#110](https://github.com/abilita-edu-trust/iniac/pull/110) | `security/vite-vitest-upgrade` → `main` | `vite` 5.4 → 6.4.6, `vitest` 2.1 → 4.1.12; dev server listens on this computer only | Admin Panel (build tooling only) | Pass, except Dependency audit (`cross-spawn`, fixed by S1). S1 and S2 together: audit gate passes (tested). |
| DOCS | [abilita-edu-trust/roboKidovathon#40](https://github.com/abilita-edu-trust/roboKidovathon/pull/40) | `fi-2027/release-docs` → `main` | This release package | Redeploys the same sites (any push to `main` deploys) | Secret scan, Dependency audit pass. CodeQL: see B3. |

Both repositories have **"Automatically delete head branches" off**. So after a merge, a stacked PR keeps its old base, and GitHub doesn't retarget it. A5 shows how to retarget by hand.

---

# Part A: mandatory launch requirements

## Merge order and dependencies

```
A1 checks ─► A2 decisions ─► A3 backups ─►
  A4 #107 merge ─► db push ─► #37 merge ─► season SQL
    ─► A5 #38 ─► #39 (back to back) ─► #108
      ─► A6 Latvian review ─► A7 D2 (one Site CMS save per site) ─► A8–A9 verification ─► A10 go/no-go
```

| Order | Step | Needs first | Why this order |
|---|---|---|---|
| 1 | #107 merge, then `supabase db push` | A1–A3 | The migration only adds switches; every form stays open until the season SQL |
| 2 | #37 merge | 1 (not strictly: B2 treats a missing status as open) | The sites learn to show closed forms before anything closes |
| 3 | Season SQL | 2 deployed | When it commits, the sites show the closed forms at once. Run before #37, it would leave forms that look open but are refused. |
| 4 | #38, then #39 **back to back** | 2 | Stacked. While #38 is live without #39, a Site CMS *Reset* would offer the 2026 content. |
| 5 | #108 | 4 deployed | *Add* and *Reset* read `/cms/builtin`, which #38 and #39 publish |
| 6 | D2: Site CMS update | 5 deployed, A6 | Uses the new Site CMS tools and the new built-in content |

**Do steps 3 to 6 on the same day.** Between the season SQL and D2, vfi's saved hero still says "Few spots left – register now", and the competition form it leads to is closed.

**Not in the chain:**
- #109 and #110 (B1) are independent of everything above and of each other. Merge them in either order, before or after launch, but not between steps 3 and 6, so as to keep the Admin Panel stable during D2.
- #40 can go any time, except between #38 and #39.

## A1. Production database compatibility

| ☐ | Check | Who | Status |
|---|---|---|---|
| ☑ | `rest-checks.mjs`: service, site addresses, registration settings (B1 pre-apply check), saved content export, privacy of the public idea list, results, `/cms/builtin` | Us (public key, GET only) | **Done 26 Dec: exit 0, 0 FAIL** ([results](production-checks/RESULTS-2026-12-26.md)) |
| ☐ | `readonly-checks.sql` **Q1**: schema compatibility and the B1 migration's anchors. Every `ok` must be true. | Supabase owner, SQL Editor | **Pending** |
| ☐ | **Q2–Q4**: cities and closure settings, InnoHack switches, saved content versions (vfi 45, Riga 10, IBK 36, esk 10, vxo 3 expected) | Supabase owner | **Pending** |
| ☐ | **Q5, Q6**: migration history matches `main`. No rows expected; any row is explained before #107. | Supabase owner | **Pending** |
| ☐ | Right before the push: `supabase migration list` and `supabase db push --dry-run`. Exactly one pending migration: `20261221100000_fut_inno_close_completed_season`. | Supabase owner | At A4 |

The queries and what to look for: [production-checks/README.md](production-checks/README.md) §2.

## A2. Decisions and confirmations (organisers)

| ☐ | # | Decision | Default if not changed |
|---|---|---|---|
| ☐ | 1 | Blix is vfi's "Robotics-Kit Partner" and **not** listed for Riga | As shown |
| ☐ | 2 | Riga partners: **INIAC** (Programme & Pedagogy Partner) and **SkillSkolan** (Education & Technology Partner) only | As shown |
| ☐ | 3 | SkillSkolan's role "Education & Technology Partner" / "Utbildnings- och teknikpartner" / "Izglītības un tehnoloģiju partneris" | As shown |
| ☐ | 4 | Winter Fest badge kept on the vfi and Riga heroes | Kept |
| ☐ | 5 | Riga RoboKidovation: school-level event **6 February 2027, International School of Riga**; sessions 20 and 27 January and 3 February 2027 | As shown |
| ☐ | 6 | Kid InnoHack in Riga: Swedish format; dates, places and cost "to be announced" | As shown |
| ☐ | 7 | University Grand Finale "under discussion"; no university, date or venue named | As shown |
| ☐ | 8 | 2026 achievements labelled as events that took place **in Sweden**; no Swedish partner or venue shown as Latvian | As shown |
| ☐ | 9 | Results hidden until published; timing is the organisers' decision | Hidden |
| ☐ | 10 | **Season SQL list**: which forms and votes close per city (`supabase/manual/fut_inno_close_2026_season.sql` in #107). Riga isn't touched. | Needed before it runs |
| ☐ | 11 | MISV, 5 December 2026: the card includes Build & Play and the Kid InnoHack kickoff | As shown |
| ☐ | 12 | vfi site name stays "Västerås Future Innovators 2026" in the header and footer | Stays |
| ☐ | 13 | **New (26 Dec): vfi header menu links.** Production has Home · RoboKidovation · Future InnoHack · Events · Register · About · Contact (→ `/ibk#contact`). The release has Home · Competition · Events · Register · About · Contact (→ `/#contact-us`). | **Keep production's** (recommended) |
| ☐ | 14 | **New: vfi hero fact boxes.** Production has 4 boxes in English and Swedish. The release has 6 boxes in English only, including "Next · Riga (planned) 6 February 2027". | **Keep production's** |
| ☐ | 15 | **New: Riga partner logo "Indisk Barn Clubb, Ecosystem Partner"**, added on production after the update was prepared. The reset removes it, in line with item 2. | Removed. If IBK stays a Riga partner, untick *Logos* in that step. |

## A3. Backups before the first change

| ☐ | Backup | Who | How |
|---|---|---|---|
| ☐ | **Database** | Supabase owner | If the plan has backups: Dashboard → Database → Backups shows today's. In any case, a logical dump with the Supabase CLI (read-only): `supabase db dump --linked -f schema.sql`, `supabase db dump --linked --data-only -f data.sql`, `supabase db dump --linked --role-only -f roles.sql`. **It contains personal data** (registrations, guardian confirmations): keep it in the owner's secure storage, never in a repository or chat. |
| ☐ | **Saved Site CMS content** | Us | Rerun `rest-checks.mjs` on the day: it exports vfi and Riga again and records IBK, esk and vxo. The Site CMS History also keeps every saved version (vfi 45, Riga 10 today). |
| ☐ | **Settings the season SQL changes** | Supabase owner | The season SQL lists every setting before and after. Save that last result: its undo uses it. |
| ☐ | **What the websites serve now** | Repository admin 🔒 | Tag both repositories before the first merge: roboKidovathon `main` 7a71a66 (served by `deploy` 97993f3), iniac `main` b4c1f75 (`deploy` 3fbd63d). Deploys use `force_orphan`, so the `deploy` branch history is replaced each time. A tag on `main` lets the *Deploy* workflow rebuild the old site in one run. |

## A4. Season closure: #107, `db push`, #37, season SQL

| ☐ | Step | Check afterwards |
|---|---|---|
| ☐ | 🔒 Mark #107 ready, merge with *Create a merge commit* | iniac CI on `main` (lint-and-build, rls-tests) passes; the *Deploy* workflow runs and passes |
| ☐ | 🔒 `supabase db push` (after the dry run in A1) | Rerun `rest-checks.mjs`: "Migration: applied", every city still `registrations_open = true` |
| ☐ | 🔒 Mark #37 ready, merge | roboKidovathon *Deploy* on `main` passes (`npm test`, build). `verify-live.mjs current` passes: all sites load. |
| ☐ | 🔒 Season SQL, the agreed list (A2 #10) | Its last result lists each setting before and after. vfi, esk and vxo show the completed forms and the vote as closed. Riga, workshop bookings, school enquiries, volunteers and partners stay open. |

**Rollback**
- Season SQL: the undo at the end of the file, using the saved before/after result.
- Migration: `supabase/manual/fut_inno_close_completed_season_rollback.sql`, one transaction. It was tested on the replayed database, and it changes no registration, idea, vote, score or guardian confirmation.
- #37: see "Rolling back a website deploy" below.

## A5. CI after each stacked PR is retargeted to `main`

roboKidovathon's PR checks (CodeQL, Dependency audit, Secret scan) run only on PRs to `main`, and only on *opened*, *new commits* and *reopened*. **Changing the base doesn't start them.** The PR checks also don't run the tests or the build: only the *Deploy* workflow does, after the merge.

For **#38** (after #37 is merged), then the same for **#39** (after #38 is merged):

| ☐ | Step | Expect |
|---|---|---|
| ☐ | 🔒 PR → **Edit** (next to the title) → base `main` → *Change base* | The diff still shows only that PR's files: **10** for #38, **34** for #39 |
| ☐ | 🔒 **Close pull request**, then **Reopen pull request**. This starts the checks without changing any code. | CodeQL (2 checks), Dependency audit and Secret scan run |
| ☐ | Wait for the checks | All green. Any new CodeQL alert is read before merging. |
| ☐ | Local run on GitHub's merge result: `git fetch origin pull/<n>/merge && git checkout FETCH_HEAD && npm ci && npm test && npm run build` | #38: **176/176** tests, build has `dist/cms/builtin/*.json` and `dist/.htaccess`. #39: **200/200** tests, build OK. |
| ☐ | 🔒 Mark ready, merge with *Create a merge commit* | *Deploy* on `main` passes |

After **#39** is deployed:
- `rest-checks.mjs`: `/cms/builtin/vfi.json` and `/cms/builtin/riga.json` are JSON, with `Access-Control-Allow-Origin: *`.
- `verify-live.mjs release`: every check passes (A9).

Then 🔒 **#108**: merge. Once the Admin Panel is deployed, the Riga Site CMS lists "Built-in sections not in the saved content" (*2026 season in Sweden*, *Riga 2027*, *Opportunities*).

The iniac PRs (#107, #108, #109, #110) target `main` directly. Their CI already runs: lint-and-build, rls-tests, Secret scan, Migration check, Dependency audit.

**Note on rls-tests.** It runs on every iniac PR push and every merge to `main`, against the **live** project, with the service-role key. It creates and deletes throwaway test accounts. This was true before this release; it's listed so nobody is surprised by test accounts appearing briefly in the logs.

## A6. Latvian review

| ☐ | Item | Where | Mandatory? |
|---|---|---|---|
| ☐ | **176 new Latvian texts** (drafts): the new sections and reset parts on Riga | [cms-update/out/latvian-review.csv](cms-update/out/latvian-review.csv). The rerun on production content gave the same sheet. | **Yes**, by a native Latvian speaker, before D2, so the corrections go into the same save |
| ☐ | **6 texts with no Latvian** (English shows in Latvian mode) | Same sheet | **Yes**: add Latvian, or accept English for each |
| ☐ | 296 existing Latvian texts | Same sheet | No (B2) |

If the review comes after D2, apply the corrections as a second Site CMS save on Riga, then rerun `verify.ts` and `verify-live.mjs final`.

## A7. Site CMS content update (D2): vfi and Riga

| ☐ | Step | Check |
|---|---|---|
| ☐ | On the day: rerun `rest-checks.mjs`, `apply.ts` and `verify.ts` on a fresh export ([production-checks/README.md](production-checks/README.md) §3) | If vfi is still at version 45 and Riga at 10, the output is identical to [cms-update/out-production/](cms-update/out-production/). If not, review the new `vfi.md` and `riga.md` before saving. |
| ☐ | Apply the A2 decisions 13–15 and the Latvian corrections (A6) | None |
| ☐ | 🔒 An admin follows [vfi.md](cms-update/out-production/vfi.md) (**59 field changes**) and **saves vfi once** | Site CMS History shows the new version, with the change log from `vfi.md` |
| ☐ | 🔒 Same with [riga.md](cms-update/out-production/riga.md) (**715 field changes**, most in the three new sections), **one save** | Same |
| ☐ | **IBK, esk and vxo are not opened or saved** | `rest-checks.mjs`: IBK 36, esk 10, vxo 3, unchanged |

**Rollback:** Site CMS → History → **Restore** vfi version 45 and Riga version 10. Or use *Earlier version…* on one section.

## A8. Approved media and results

| ☐ | Check | Expect |
|---|---|---|
| ☐ | Only media marked *Approved to publish* is shown on vfi and on Riga's *Sweden 2026* section | No other item shows. Saved content and the media bucket are public data, so only media with consent from everyone shown is uploaded, and never pupils' names ([README §6](README.md)). |
| ☐ | No results are published unless the organisers decided to | "See the winners" hidden on vfi and Riga (today: none published) |
| ☐ | No invented facts: no participant numbers, winners, prices, partners or dates that weren't confirmed | `verify.ts` and `verify-live.mjs final` content checks, and A2 |

The sites work without any media or results. Adding approved media and publishing the 12 December results are B2.

## A9. Desktop and mobile production verification

**Automated:** read-only. It never submits a form. [production-checks/verify-live.mjs](production-checks/verify-live.mjs).

| ☐ | When | Run | Must pass |
|---|---|---|---|
| ☑ | Before the release (26 Dec) | `node verify-live.mjs current <out>` | **Done: 22/22 PASS** |
| ☐ | After #39 is deployed | `node verify-live.mjs release <out>` | Everything in *current*, plus:<br>• the events pages load;<br>• `/cms/builtin` is JSON the Admin Panel can read;<br>• vfi has *2026 season in Sweden*, *Riga 2027*, *Opportunities* in that order, and Riga has *Riga 2027*, *2026 season in Sweden*, *Opportunities*;<br>• every enquiry button opens the right form tab;<br>• the mentor forms offer only current events. |
| ☐ | After D2 | `node verify-live.mjs final <out>` | Everything above, plus Riga in English and Latvian:<br>• no Swedish venues, partners, dates, prices or curriculum outside the Swedish journey;<br>• the Swedish journey is labelled as Sweden;<br>• "12–13 February" is gone;<br>• 6 February 2027 at the International School of Riga;<br>• the University Grand Finale is under discussion;<br>• no Swedish words in Latvian mode.<br>Also vfi's hero says "season completed". |
| ☐ | After D2 | `rest-checks.mjs` | D2 applied on vfi and Riga; IBK, esk and vxo unchanged |

Every run checks, at **1280 px and 390 px**:
- vfi in English and Swedish, and Riga in English and Latvian (the events pages from *release* on);
- that pages load without script errors and without sideways scrolling;
- the language choice;
- vfi's footer `contact@robokidovation.se`;
- that IBK, esk and vxo still load.

It records whether "See the winners" is shown, for information only.

Rehearsed against the release code locally: 45/48. The 3 that can't pass locally (`/cms/builtin` headers, saved footer) are covered on production.

**By hand, on real devices** (an iPhone with Safari, an Android phone with Chrome, a desktop browser):

| ☐ | Check | vfi | Riga |
|---|---|---|---|
| ☐ | Menu opens and closes; every link goes somewhere | ☐ | ☐ |
| ☐ | Language switch: English ↔ Swedish (vfi), English ↔ Latvian (Riga); text changes everywhere, nothing half-translated | ☐ | ☐ |
| ☐ | Hero, events, *2026 season in Sweden*, *Riga 2027*, *Opportunities* read correctly; Swedish events labelled as Sweden on Riga | ☐ | ☐ |
| ☐ | Each enquiry button (schools, universities, sponsors, industry and mentors) opens the right form, pre-selected. **Don't submit** on production. | ☐ | ☐ |
| ☐ | Closed 2026 forms and the vote show as closed; workshop and demo booking stays open | ☐ | ☐ |
| ☐ | Footer: contact details and links | ☐ | ☐ |
| ☐ | Other sites unchanged: indiskbarnklubb.se, esk.iniac.se, vxo.iniac.se | ☐ | ☐ |

## A10. Go / no-go

- ☐ A1–A9 complete, with each 🔒 step approved.
- ☐ No FAIL in `verify-live.mjs final` or `rest-checks.mjs`.
- ☐ The organisers sign off on vfi and Riga.
- ☐ The January 2027 outreach can link to https://vfi.iniac.se and https://riga.iniac.se.

## Rolling back a website deploy

| What | Fastest | Then |
|---|---|---|
| roboKidovathon (#37, #38, #39, #40) | Actions → *Deploy* → *Run workflow* from the pre-release tag (A3). It rebuilds and publishes the old site in one run. | Revert the merge commit(s) on `main` (*Revert* button on the PR), so `main` matches what's live |
| iniac Admin Panel (#107, #108, #109, #110) | Revert the merge commit on `main`. CI passes, then *Deploy* publishes. | For #107, also the database rollback (A4) |
| Site CMS content (D2, Latvian corrections) | Site CMS → History → Restore | None |
| Database | Season SQL undo, then the migration rollback (A4) | The A3 dump is the last resort, and only with the owner |

---

# Part B: optional improvements (don't hold the launch)

## B1. Security (independent, recommended soon)

- **#109 and #110**, in either order. Together they make the iniac Dependency audit pass:
  - production dependencies: 0 critical, 6 high, 7 moderate, 1 low;
  - all dependencies: 0 critical, 6 high, 15 moderate, 1 low.
- What remains needs separate upgrades, each its own PR after launch:
  - `@lovable.dev/mcp-js` 0.20 → 3.7.3 (major; fixes `@modelcontextprotocol/sdk`). Not in the browser bundle.
  - `react-router` 7 (major; in the browser bundle);
  - `zod` 4 (major);
  - an in-range `npm audit fix` for `body-parser`, `ws` (high) and `hono`, `@hono/node-server`, `glob`, `minimatch`, `sucrase`, `semver`, `typescript-eslint` (moderate);
  - `postcss-selector-parser` via `@tailwindcss/typography` (moderate), and `esbuild` nested under `@lovable.dev/mcp-js` (low).
  - Details are in the #110 description.
- **Supabase `mcp` edge function**: the committed file imports a local Windows path. It was investigated separately ([comment on abilita-edu-trust/iniac#110](https://github.com/abilita-edu-trust/iniac/pull/110#issuecomment-8091238014)). **Don't deploy it from the committed file.** The owner can check its deploy date and logs. Regenerate it only on macOS, Linux or CI, with approval.
- roboKidovathon: production audit lists `axios` and `follow-redirects` (high). Dev-only: `vite`, `vitest`, `tinypool`.
- rls-tests against the live project: move to a separate test project.

## B2. Content, when the organisers are ready

- Approved photos and videos on vfi's *2026 season in Sweden*. They show on Riga's Sweden section too.
- Publish the 12 December 2026 results in the Admin Panel. The winners link appears by itself.
- Native review of the 296 existing Latvian texts.

## B3. Release package (#40)

- Merge any time except between #38 and #39. It redeploys the same sites.
- CodeQL on #40:
  - the high alert in `cms-update/apply.ts` (Markdown escaping) is fixed in this update, with the same output;
  - the medium alert, "network data written to file" in `rest-checks.mjs`, is what that script is for (it saves the export for `apply.ts`). It can be dismissed as *Won't fix*.

## B4. Known website follow-ups (after the freeze)

- IBK's volunteer form, configured separately, still lists the completed December 2026 events.
- Riga's register form shows Swedish grade names in English mode. Latvian mode is translated.
- Region and language controls are below 44 px (platform-wide accessibility task).
- Supabase egress, to avoid another 402 ([../step-1/supabase-402-recovery.md](../step-1/supabase-402-recovery.md) §3):
  - load pictures only when scrolled to;
  - shrink uploads;
  - host videos outside Supabase.

---

## Test record

| PR | Tests | Lint / types | Build |
|---|---|---|---|
| #107 B1 | Database replay (PGlite, 153 migrations) **55/55**: migration, season SQL, rollback, re-apply. App 555 pass / 14 skipped. | lint 0 errors | OK |
| #37 B2 | **154/154** | tsc OK | OK |
| #38 C1 | **176/176** | tsc OK | OK, with `cms/builtin/*.json` and `.htaccess` |
| #39 D1 | **200/200**, every enquiry route | tsc OK | OK |
| #108 C2 | **577 pass / 14 skipped** | lint 0 errors; tsc: same 12 errors as `main` | OK |
| #109 S1 | 555 / 14 | lint 0 errors | OK |
| #110 S2 | 555 / 14, also on Node 20 | lint 0 errors; tsc: same 12 as `main`; `vite.config.ts` 0 | OK (`build` and `build:dev`); dev server checked |
| #109 + #110 together | 555 / 14; `npm ci` OK; audit gate **passes** | none | OK |
| #40 | `verify.ts` **17/17** (prepared and production content); previews 34/34; enquiry replay 7/7; production checks on the replay all pass; **production REST checks exit 0**; **`verify-live` current 22/22** | none | none |

All runs were local worktrees of the PR branches, 21–26 December 2026. The only production access was read-only: public pages, and GET requests with the public key.
