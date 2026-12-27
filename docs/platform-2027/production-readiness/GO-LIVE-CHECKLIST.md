# vfi.iniac.se and riga.iniac.se: go-live checklist

The one checklist for launching vfi.iniac.se and riga.iniac.se. Updated **26 December 2026** with the organisers' decisions of that day.

**Development freeze**
- No further features, redesigns, regional websites or architecture changes for this release.
- In scope: the eight pull requests below, the Site CMS content update, and fixes to problems found while checking them.
- One such fix was made on 26 December: the desktop header on #39 (A9).

**State today**
- All eight PRs are **drafts**. Nothing is merged or deployed.
- No production SQL has been run. No production Site CMS content has been changed. The subscription is unchanged.
- Supabase is back. The read-only checks that need no login have been run: [production-checks/RESULTS-2026-12-26.md](production-checks/RESULTS-2026-12-26.md).

**Every step marked 🔒 waits for its own approval:**
- each merge;
- the migration, if it isn't applied automatically;
- the season SQL;
- each Site CMS save.

**Documents for this release:**
- [SUPABASE-OWNER-ACTIONS.md](SUPABASE-OWNER-ACTIONS.md): Q1–Q6, the GitHub integration, the `mcp` function, backups.
- [SEASON-CLOSURE-LIST.md](SEASON-CLOSURE-LIST.md): what closes and what stays open, for approval.
- [cms-update/out-production/](cms-update/out-production/): the Site CMS instructions, the review of every change, and the Latvian review workbook.

Part A is mandatory for launch. Part B is optional and doesn't hold the launch.

---

## The eight pull requests

| Step | PR | Branch → base | What it does | Deploys on merge | CI now |
|---|---|---|---|---|---|
| B1 | [abilita-edu-trust/iniac#107](https://github.com/abilita-edu-trust/iniac/pull/107) | `fut-inno/close-completed-season` → `main` | Season closure, database. One migration (per-city switches that default to open; changes nothing on its own), plus the season SQL and its rollback in `supabase/manual/`. | Admin Panel (no app change). **The migration is very likely applied by the Supabase GitHub integration:** see "Release sequence". | Pass, except Dependency audit (red on `main` since 7 Dec) |
| B2 | [abilita-edu-trust/roboKidovathon#37](https://github.com/abilita-edu-trust/roboKidovathon/pull/37) | `close-completed-season` → `main` | Season closure, websites: closed forms and votes show as closed | vfi, esk, vxo, riga, indiskbarnklubb.se | Pass |
| C1 | [abilita-edu-trust/roboKidovathon#38](https://github.com/abilita-edu-trust/roboKidovathon/pull/38) | `fi-2027/cms-builtin-sections` → `close-completed-season` (**stacked**) | Each site publishes its built-in sections at `/cms/builtin/<site>.json`. No visible change. 10 files. | Same sites | None yet: needs retargeting (A5) |
| D1 | [abilita-edu-trust/roboKidovathon#39](https://github.com/abilita-edu-trust/roboKidovathon/pull/39) | `fi-2027/vfi-riga` → `fi-2027/cms-builtin-sections` (**stacked**) | vfi and Riga 2027 built-in content: Riga 2027, the 2026 season in Sweden, opportunities, events, enquiry routes, region switch. 34 files. Head **f00c4ee** (header fix, 26 Dec). | Same sites | None yet: needs retargeting (A5) |
| C2 | [abilita-edu-trust/iniac#108](https://github.com/abilita-edu-trust/iniac/pull/108) | `fut-inno/site-cms-section-tools` → `main` | Site CMS: meaningful section names, add missing built-in sections, reset one section. No migration. | Admin Panel | Pass, except Dependency audit (as `main`) |
| S1 | [abilita-edu-trust/iniac#109](https://github.com/abilita-edu-trust/iniac/pull/109) | `security/cross-spawn-audit` → `main` | `cross-spawn` 7.0.6 → 7.1.2 (lockfile only) | Admin Panel (no behaviour change) | Pass, except Dependency audit (`vite`, fixed by S2) |
| S2 | [abilita-edu-trust/iniac#110](https://github.com/abilita-edu-trust/iniac/pull/110) | `security/vite-vitest-upgrade` → `main` | `vite` 5.4 → 6.4.6, `vitest` 2.1 → 4.1.12; dev server listens on this computer only | Admin Panel (build tooling only) | Pass, except Dependency audit (`cross-spawn`, fixed by S1). Together: audit gate passes (rerun 26 Dec). |
| DOCS | [abilita-edu-trust/roboKidovathon#40](https://github.com/abilita-edu-trust/roboKidovathon/pull/40) | `fi-2027/release-docs` → `main` | This release package | Redeploys the same sites (any push to `main` deploys) | Secret scan, Dependency audit pass. CodeQL: see B3. |

Both repositories have **"Automatically delete head branches" off**. So after a merge, a stacked PR keeps its old base, and GitHub doesn't retarget it. A5 shows how to retarget by hand.

**Only #107 contains a database migration.** #108, #109, #110 and the roboKidovathon PRs add none.

---

# Part A: mandatory launch requirements

## Release sequence

### The earlier contradiction, resolved

#107 contains two different things:

| Part of #107 | What it does | When it runs |
|---|---|---|
| **Migration** `20261221100000_fut_inno_close_completed_season` | Adds two per-city settings whose defaults mean "open" (`idea_voting_open = true`, `registration_closed_forms = {}`), and the read-only function `fut_inno_city_status`. It teaches three functions to refuse a form or vote **only when a city's setting says it is closed**. Right after it, **nothing is closed**. | When #107 is merged: automatically, or by `supabase db push` |
| **Season SQL** `supabase/manual/fut_inno_close_2026_season.sql` | Sets those settings for the three Swedish cities, and switches off Kid/Young InnoHack and Winter Splash registration. **This is what closes things.** | By hand, in the SQL Editor, **after #37 is live**. Never automatic. |

Both statements were right, but my earlier approval question ran them together. "Merge #107 and apply its migration first" means: the inert migration goes first. "The season SQL runs after #37 is live" means: the part that closes forms goes after the websites can show it.

### Does merging #107 run its migration automatically?

**Very likely yes, through the Supabase GitHub integration, not through our GitHub Actions.** The owner confirms it in [SUPABASE-OWNER-ACTIONS.md](SUPABASE-OWNER-ACTIONS.md) §2.

- **Our workflows don't touch the database.**
  - iniac's *CI* runs lint, build and `rls-tests`.
  - iniac's *Deploy* (after *CI* on `main`) publishes the Admin Panel.
- **The Supabase GitHub integration is connected to the iniac repository.**
  - Every push to `main` since 27 October 2026 has a passing *Supabase Preview* check, including pushes that changed no database file.
  - On PRs, that check says preview branches are disabled.
- **What Supabase's documentation says.** With **Deploy to production** on, a merge to the production branch:
  - applies new migrations to production;
  - deploys only the Edge Functions declared in `supabase/config.toml`.
- **What that means here:**
  - iniac's `config.toml` declares no functions, so **no merge deploys the `mcp` Edge Function**, or any other.
  - Files in `supabase/manual/` are **never** run automatically.
- **Q5 tells us too:** no rows means production already has every migration on `main`, which is what automatic deployment would produce.

Either way, the sequence below is safe: the migration changes no behaviour, whether it lands at the merge or a few minutes later by `db push`.

### The coordinated sequence

Do steps 3 to 6 on **the same day**, at a quiet time (evening).

| # | Step | Who | Done when | State of registrations after this step |
|---|---|---|---|---|
| 0 | **Prerequisites.** Q1–Q6 clean; integration setting known; backups (A3); approvals: season list, Site CMS plan, Latvian review (A2, A6) | Owner, organisers | A1–A3 ticked | Unchanged |
| 1 | 🔒 **Merge #107.** If "Deploy to production" is off: 🔒 `supabase db push` (dry run first) | Repo admin, owner | Q1: *Season-closure migration applied?* says `applied`, all `ok` true. Q2: every city open, nothing closed. | **Unchanged: everything open.** The live sites don't read the new settings yet. |
| 2 | 🔒 **Merge #37** | Repo admin | *Deploy* on `main` passes; `verify-live.mjs current` passes | **Unchanged: everything open.** The sites now read each city's status, which says open. |
| 3 | 🔒 **Season SQL**, the approved list ([SEASON-CLOSURE-LIST.md](SEASON-CLOSURE-LIST.md)) | Owner | Its before/after result shows only the three Swedish cities and three switches changed; result saved | **Swedish 2026 forms and votes closed.** The database refuses them, and the sites show them closed on the next page load. Riga untouched. |
| 4 | 🔒 **#38, then #39, back to back** (A5) | Repo admin | Both *Deploy* runs pass; `verify-live.mjs release` passes | Unchanged from step 3 |
| 5 | 🔒 **Merge #108** | Repo admin | Admin Panel deployed; the Riga Site CMS lists the three new built-in sections | Unchanged |
| 6 | 🔒 **D2: Site CMS update**, one save per site (A7) | Admin | A7 checks | Unchanged; content only |
| 7 | **Verification** (A8, A9), go/no-go (A10) | Us, organisers | All pass | Unchanged |

**Why this order avoids inconsistent registrations:**
- **Season SQL before #37 would be inconsistent.** The old sites would keep showing the closed forms as open; visitors would fill them in and get a database error. After #37, a closed form is shown as closed from the start.
- **#37 before the migration is harmless, but not needed.** #37 treats a missing status as open. Applying the migration first means #37 reads the real settings from its first page load.
- **The season SQL can't run without the migration.** Its columns don't exist before it, so the transaction fails and changes nothing.
- **Steps 3 to 6 on the same day.** In between, vfi's saved hero still says "Few spots left – register now", and the competition form it leads to is closed. D2 replaces that hero.
- **Someone already filling in a form during step 3** gets the database's refusal when they submit. Nothing is half-saved. A quiet time keeps this rare.
- **Riga is never touched.** Its row isn't in the season SQL; its forms file under Riga; the Swedish InnoHack switches don't apply to it ([SEASON-CLOSURE-LIST.md](SEASON-CLOSURE-LIST.md)).

**Not in the chain:**
- **#109 and #110** (security): coordinated with each other, before or after launch, but **not between steps 3 and 6**, so the Admin Panel stays unchanged during D2. The procedure is in B1.
- **#40** can go any time, except between #38 and #39.

## A1. Production database compatibility

| ☐ | Check | Who | Status |
|---|---|---|---|
| ☑ | `rest-checks.mjs`: service, site addresses, registration settings (B1 pre-apply check), saved content export, privacy of the public idea list, results, `/cms/builtin` | Us (public key, GET only) | **Done 26 Dec: exit 0, 0 FAIL** ([results](production-checks/RESULTS-2026-12-26.md)) |
| ☐ | **Q1**: schema compatibility and the B1 migration's anchors. Every `ok` must be true. | Supabase owner, SQL Editor | **Pending.** The exact queries and expected results: [SUPABASE-OWNER-ACTIONS.md](SUPABASE-OWNER-ACTIONS.md) §1 |
| ☐ | **Q2–Q4**: cities and closure settings; InnoHack switches; saved content versions (vfi 45, Riga 10, IBK 36, esk 10, vxo 3 expected) | Supabase owner | **Pending** |
| ☐ | **Q5, Q6**: migration history matches `main` (153 migrations; checked against `main` on 26 Dec). No rows expected. | Supabase owner | **Pending** |
| ☐ | **GitHub integration**: is "Deploy to production" on, and is the production branch `main`? | Supabase owner | **Pending** (§2) |
| ☐ | **`mcp` Edge Function**: deployed? last deploy date? used? Look only. | Supabase owner | **Pending** (§3). Doesn't hold the launch. |

## A2. Decisions and confirmations (organisers)

**Decided on 26 December 2026** (built into the Site CMS instructions):

| # | Decision | How the update follows it |
|---|---|---|
| 1 | Keep vfi's production menu links and add the Riga connection | vfi menu: Home · RoboKidovation · Future InnoHack · **Riga 2027** · Events · Register · About · Contact. Production's links are untouched; Riga 2027 (`/#riga-2027`) is inserted. The Riga menu gets **Events** (`/riga/events`) and **Sweden 2026** (`/riga#season-2026`). |
| 2 | Keep vfi's four bilingual hero fact boxes; showcase Riga in its own section | The fact boxes stay exactly as saved. Riga is shown in the *Riga 2027* section and the hero's event card. |
| 3 | Riga partner strip: INIAC and SkillSkolan; IBK only if confirmed; Blix only if confirmed | INIAC (Programme & Pedagogy Partner) and SkillSkolan (Education Delivery Partner), with production's roles. Blix and Indisk Barn Clubb are removed, and so is the Blix clause in Riga's footer. vfi's partner strip is unchanged. |
| 4 | Swedish 2026 achievements on both sites | The *2026 season in Sweden* section on vfi and on Riga, labelled as events that took place in Sweden |
| 5 | No unverified winners, results or unapproved media | Results hidden until published; only media marked *Approved to publish* shows (A8) |

**Still to confirm** (the default applies if nothing changes):

| ☐ | # | Confirmation | Default |
|---|---|---|---|
| ☐ | 6 | **Season closure list**: [SEASON-CLOSURE-LIST.md](SEASON-CLOSURE-LIST.md), including Växjö (competition and Build & Play closed although none were planned) and Eskilstuna (hackathon not closed) | As listed. **Needed before step 3.** |
| ☐ | 7 | **Blix** confirmed as a Riga partner? | Not shown on Riga. If confirmed: in [riga.md](cms-update/out-production/riga.md), skip *Delete Blix* in step 6, and keep the footer description in step 10 (still add the two links). |
| ☐ | 8 | **IBK** (Indisk Barn Clubb) confirmed as a Riga partner? | Not shown on Riga. If confirmed: skip *Delete Indisk Barn Clubb* in step 6. |
| ☐ | 9 | **Winter Fest 2026 badge** on vfi's hero (a production edit; it has no link) | **Kept, as an unrelated production edit.** It can be switched off in the hero's *Promo* part after the season, by the organisers. |
| ☐ | 10 | Riga RoboKidovation: school-level event **6 February 2027, International School of Riga**; sessions 20 and 27 January and 3 February 2027 | As shown |
| ☐ | 11 | Riga's Young Future InnoHack: the editors' programme is kept; only "12–13 February" becomes "Dates to be announced" (EN) / "Datumi tiks paziņoti" (LV) | As shown |
| ☐ | 12 | University Grand Finale "under discussion"; no university, date or venue named | As shown |
| ☐ | 13 | vfi site name stays "Västerås Future Innovators 2026" in the header and footer | Stays |
| ☐ | 14 | vfi hero event cards in Swedish: the date and title of each card show in English (for example "2 DECEMBER 2026", "RoboKidovation · Eskilstuna"), because the built-in cards have no separate Swedish for them. The other Swedish text is translated. | Accept, or type Swedish in the card's date and title in the same save |

## A3. Backups before the first change

| ☐ | Backup | Who | How |
|---|---|---|---|
| ☐ | **Database** | Supabase owner | [SUPABASE-OWNER-ACTIONS.md](SUPABASE-OWNER-ACTIONS.md) §4: today's backup in the dashboard, and a logical dump with the CLI. **It contains personal data**: keep it in the owner's secure storage, never in a repository or chat. |
| ☐ | **Saved Site CMS content** | Us | See A7: export and version check immediately before saving. The Site CMS History also keeps every saved version (vfi 45, Riga 10 today). |
| ☐ | **Settings the season SQL changes** | Supabase owner | The season SQL lists every setting before and after. Save that last result: its undo uses it. |
| ☐ | **What the websites serve now** | Repository admin 🔒 | Tag both repositories before the first merge: roboKidovathon `main` 7a71a66 (served by `deploy` 97993f3), iniac `main` b4c1f75 (`deploy` 3fbd63d). Deploys use `force_orphan`, so the `deploy` branch history is replaced each time. A tag on `main` lets the *Deploy* workflow rebuild the old site in one run. |

## A4. Season closure: details for steps 1 to 3

| ☐ | Step | Check afterwards |
|---|---|---|
| ☐ | 🔒 Mark #107 ready, merge with *Create a merge commit* | iniac *CI* on `main` passes; *Deploy* passes; the *Supabase* check on the merge commit passes |
| ☐ | Migration: automatic, or 🔒 `supabase migration list` → `supabase db push --dry-run` (exactly one pending: `20261221100000_fut_inno_close_completed_season`) → 🔒 `supabase db push` | Q1 and Q2 again ([owner doc](SUPABASE-OWNER-ACTIONS.md) §5). Rerun `rest-checks.mjs`: "Migration: applied", every city still open. |
| ☐ | 🔒 Mark #37 ready, merge | roboKidovathon *Deploy* on `main` passes (`npm test`, build). `verify-live.mjs current` passes: all sites load. |
| ☐ | 🔒 Season SQL, the approved list (A2 #6) | The last result lists each setting before and after, and is saved. vfi, IBK, esk and vxo show the completed forms and the vote as closed. Riga, bookings, school enquiries, volunteers, partners and mentors stay open. |

**Rollback**
- **Season SQL:** the undo at the end of the file, using the saved before/after result.
- **Migration:** `supabase/manual/fut_inno_close_completed_season_rollback.sql`, one transaction.
  - It was tested on the replayed database.
  - It changes no registration, idea, vote, score or guardian confirmation.
  - If the integration applies migrations automatically, revert #107 on `main` as well, so it isn't applied again.
- **#37:** see "Rolling back a website deploy" below.

## A5. CI after each stacked PR is retargeted to `main`

roboKidovathon's PR checks (CodeQL, Dependency audit, Secret scan) run only on PRs to `main`, and only when a PR is opened, gets new commits or is reopened. **Changing the base doesn't start them.** The PR checks also don't run the tests or the build: only the *Deploy* workflow does, after the merge.

For **#38** (after #37 is merged), then the same for **#39** (after #38 is merged):

| ☐ | Step | Expect |
|---|---|---|
| ☐ | 🔒 PR → **Edit** (next to the title) → base `main` → *Change base* | The diff still shows only that PR's files: **10** for #38, **34** for #39 |
| ☐ | 🔒 **Close pull request**, then **Reopen pull request**. This starts the checks without changing any code. | CodeQL (2 checks), Dependency audit and Secret scan run |
| ☐ | Wait for the checks | All green. Any new CodeQL alert is read before merging. |
| ☐ | Local run on GitHub's merge result: `git fetch origin pull/<n>/merge && git checkout FETCH_HEAD && npm ci && npm test && npm run build` | #38: **176/176** tests; the build has `dist/cms/builtin/*.json` and `dist/.htaccess`. #39: **200/200** tests, build OK. |
| ☐ | 🔒 Mark ready, merge with *Create a merge commit* | *Deploy* on `main` passes |

After **#39** is deployed:
- `rest-checks.mjs`: `/cms/builtin/vfi.json` and `/cms/builtin/riga.json` are JSON, with `Access-Control-Allow-Origin: *`.
- `verify-live.mjs release`: every check passes (A9).

Then 🔒 **#108**: merge. Once the Admin Panel is deployed, the Riga Site CMS lists "Built-in sections not in the saved content" (*2026 season in Sweden*, *Riga 2027*, *Opportunities*).

The iniac PRs (#107, #108, #109, #110) target `main` directly. Their CI already runs: lint-and-build, rls-tests, Secret scan, Migration check, Dependency audit.

**Note on rls-tests.** It runs on every iniac PR push and every merge to `main`, against the **live** project, with the service-role key. It creates and deletes throwaway test accounts. This was true before this release. It's listed so nobody is surprised by test accounts appearing briefly in the logs.

## A6. Latvian review

The update now keeps the editors' own Riga content wherever the decisions allow, so fewer new Latvian texts are needed than in the first plan (176 new, 6 missing).

| ☐ | Item | Where | Mandatory? |
|---|---|---|---|
| ☐ | **68 new Latvian texts** (drafts): the three new sections, the hero, and the dates and footer edited on Riga | [cms-update/out-production/latvian-review.xlsx](cms-update/out-production/latvian-review.xlsx), sheet *New Latvian* (also as [CSV](cms-update/out-production/latvian-review.csv)), with the English source next to each | **Yes**, by a native Latvian speaker, before D2, so the corrections go into the same save |
| ☐ | **10 texts with no Latvian** (English shows in Latvian mode): six measurements (244 × 122 CM, 3 h, T − 3 h, 15 min, 2 h, 30 min), and four names in the editors' content ("International School of Riga", "Young Inno Hack", "Young Future InnoHack", "RoboKidovation 2027") | Same workbook, sheet *No Latvian* | **Yes**: add Latvian, or accept English for each |
| ☐ | 369 existing Latvian texts | Same workbook, sheet *Existing (optional)* | No (B2) |

Seven of the 68 are the editors' own Latvian text with only the date or the Blix clause changed. The workbook marks them.

If the review comes after D2, apply the corrections as a second Site CMS save on Riga, then rerun `verify.ts` and `verify-live.mjs final`.

## A7. Site CMS content update (D2): vfi and Riga

### What changes, by category

Production was saved many times after the update was first prepared: vfi from version 13 to 45, Riga from 6 to 10. The first plan reset whole sections, which would have overwritten editors' work: **59 vfi and 715 Riga field changes**. Riga's 715 were mostly in *Audience Journeys* (542): rebuilding the Young Future InnoHack programme would have removed 129 fields the editors wrote, including their Latvian.

**The revised plan keeps every production edit the decisions don't require changing.**
- Parts the editors changed are **edited by hand**, field by field, instead of reset.
- Each such edit names the current production value. `apply.ts` refuses it if production has changed since.

| | vfi (version 45) | Riga (version 10) |
|---|---|---|
| Field changes in existing sections | **58** | **82** |
| Navigation and configuration (menu, links, buttons, section ids) | 19 | 20 |
| Translations (only a Swedish or Latvian text changes) | 0 | 0 |
| Existing customised content replaced | 19 | 20 |
| Outdated information corrected | 4 | 25 |
| New content added (fields that were empty) | 16 | 17 |
| **Sections added** (new content) | *2026 season in Sweden* (12 text fields), *Riga 2027* (31), *Opportunities* (28) | The same three |

**The customised content that is replaced, and why:**
- **vfi hero** (17 fields): described the December 2026 events as still to come. It now says the 2026 season in Sweden is completed and Riga 2027 is next.
- **vfi footer** register text (2 fields): gave the December 2026 final dates as upcoming.
- **Riga hero** (10 fields): promised a hackathon on 12–13 February 2027, which isn't confirmed.
- **Riga partner strip** (8 fields): Blix and Indisk Barn Clubb removed (decision 3).
- **Riga footer** description (2 fields): only the Blix clause is removed.

**Kept exactly as saved:** see [changes-review.md](cms-update/out-production/changes-review.md) for the full list.
- vfi: menu links (Riga 2027 added), fact boxes, Winter Fest badge, partner strip, footer description and contact.
- Riga: the Young Future InnoHack programme (only its dates change), venues, experience cards, the badge, menu links (two added), and Register and Contact.

**Every field, with production's value, the new value and the reason:** [changes-review.md](cms-update/out-production/changes-review.md) (and as [CSV](cms-update/out-production/changes-review.csv)). The step-by-step instructions: [vfi.md](cms-update/out-production/vfi.md) and [riga.md](cms-update/out-production/riga.md).

### Protecting production edits on the day

| ☐ | Step | Check |
|---|---|---|
| ☐ | Ask all Site CMS editors **not to save vfi or Riga** from step 1 below until the saves are done | Confirmed |
| ☐ | **Recoverable export:** rerun `rest-checks.mjs` ([production-checks/README.md](production-checks/README.md) §3). It exports vfi and Riga as they are saved now (content and version), and records the other sites' versions. | `vfi.saved.json`, `riga.saved.json` with today's date, kept with the person doing the update (not committed) |
| ☐ | **Version check:** compare the export with this plan | **vfi 45, Riga 10:** the plan applies as reviewed. **Higher:** rerun `apply.ts` and `verify.ts` on the new export, and review what changed: edits whose production value changed stop with "Not decided", so nothing is overwritten unseen. |
| ☐ | Rerun `verify.ts` on the result | 21/21 PASS |
| ☐ | Apply the Latvian corrections (A6) and A2 confirmations 7, 8, 14 to the instructions | None |
| ☐ | 🔒 Open vfi in the Site CMS, follow [vfi.md](cms-update/out-production/vfi.md) (58 field changes and three added sections), **save once** | Site CMS History shows the new version, with the change log from `vfi.md` |
| ☐ | 🔒 Same with [riga.md](cms-update/out-production/riga.md) (82 field changes and three added sections), **one save** | Same |
| ☐ | **IBK, esk and vxo are not opened or saved** | `rest-checks.mjs`: IBK 36, esk 10, vxo 3, unchanged |

**Built-in protection against overwriting:**
- The Site CMS save carries the version the editor opened.
- If anyone saved in between, the database refuses the save, and the editor shows "Someone saved this website after you opened it".
- If that happens: *Reload their version*, export again, rerun `apply.ts`, and redo that site. So keep each site's edit to one sitting.

**Rollback:**
- Site CMS → History → **Restore** vfi version 45 and Riga version 10 (or *Earlier version…* on one section).
- The export from the day is the last resort. Restoring from it needs SQL, so only the owner can do it, with approval.

## A8. Approved media and results

| ☐ | Check | Expect |
|---|---|---|
| ☐ | Only media marked *Approved to publish* is shown on vfi and on Riga's *Sweden 2026* section | No other item shows. Saved content and the media bucket are public data, so only media with consent from everyone shown is uploaded, and never pupils' names ([README §6](README.md)). |
| ☐ | No results are published unless the organisers decide to | "See the winners" hidden on vfi and Riga (today: none published) |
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

**Rehearsed locally on 26 December** with the real production content and the revised update: [previews/](previews/) **38/38**. This covers sections, Riga content in English and Latvian, enquiry routes, languages, layout, and the desktop header from 1280 to 1920 px in both languages.

**Header fix found by this rehearsal (#39, commit f00c4ee):**
- **The problem:** the new region switch (Sweden | Riga) next to the full desktop menu pushed the language switch and the register button off the right edge:
  - vfi at 1280–1600 px;
  - Riga at 1280–1366 and 1536–1600 px.
- **The fix:**
  - The region switch shows in the desktop header from 1800 px, and always in the mobile menu.
  - The long register label shows from 1800 px.
  - Menu links are 2 px narrower below 1536 px.
- **Measured:** everything fits from 1280 to 1920 px in English, Swedish and Latvian.
- **Below 1280 px:** the header was already clipped in production before this release. It's unchanged, and out of scope (B4).

**By hand, on real devices** (an iPhone with Safari, an Android phone with Chrome, a desktop browser at about 1280 px and a wide one):

| ☐ | Check | vfi | Riga |
|---|---|---|---|
| ☐ | Menu opens and closes; every link goes somewhere; on desktop nothing is cut off at the right | ☐ | ☐ |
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
| iniac Admin Panel (#107, #108, #109, #110) | Revert the merge commit on `main`. *CI* passes, then *Deploy* publishes. | For #107, also the database rollback (A4) |
| Site CMS content (D2, Latvian corrections) | Site CMS → History → Restore | None |
| Database | Season SQL undo, then the migration rollback (A4) | The A3 dump is the last resort, and only with the owner |

---

# Part B: optional improvements (don't hold the launch)

## B1. Security: #109 and #110, coordinated

**Combined audit, rerun 26 December** (trial merge of `main` + #109 + #110):
- The CI audit gate passes.
- **0 critical.**
- Production dependencies: 6 high, 7 moderate, 1 low.
- All dependencies: 6 high, 15 moderate, 1 low.

**Coordinated release (each merge 🔒):**
1. Before or after the launch, not between steps 3 and 6.
2. Merge #109 with *Create a merge commit*.
3. On #110, *Update branch*. Its checks rerun; expect all green, including the Dependency audit.
4. Merge #110.
5. Check that the Admin Panel loads, sign-in works and the Site CMS opens.
6. Rollback: revert #110, then #109.

**The six remaining high findings**, assessed in the private repository ([comment on abilita-edu-trust/iniac#110](https://github.com/abilita-edu-trust/iniac/pull/110#issuecomment-8104036448)):
- **None is an unacceptable risk for the vfi and Riga launch.** vfi.iniac.se and riga.iniac.se are a separate app from the one these dependencies are in.
- **Four have no production exposure:** `body-parser`, `ws`, `zod`, and the build-time use of the MCP SDK.
- **The MCP SDK pair** (`@modelcontextprotocol/sdk`, `@lovable.dev/mcp-js`) only matters if the optional `mcp` Edge Function is deployed. That function serves public, read-only curriculum data. The owner checks it (A1).
- **One `react-router` advisory applies to the Admin Panel.**
  - It was already in production before this release.
  - It is recommended for a small, separate fix soon, with approval.
  - Details are in the private comment.

**Supabase `mcp` Edge Function:**
- **Don't deploy it** from the committed file: it imports a local Windows path ([earlier comment on abilita-edu-trust/iniac#110](https://github.com/abilita-edu-trust/iniac/pull/110#issuecomment-8091238014)).
- No merge deploys it: `supabase/config.toml` declares no functions, and the workflows deploy none.
- Regenerate it only on macOS, Linux or CI, with approval.

**Also later:**
- roboKidovathon: the production audit lists `axios` and `follow-redirects` (high). Dev-only: `vite`, `vitest`, `tinypool`.
- Move rls-tests off the live project, to a separate test project.

## B2. Content, when the organisers are ready

- Approved photos and videos on vfi's *2026 season in Sweden*. They show on Riga's Sweden section too.
- Publish the 12 December 2026 results in the Admin Panel. The winners link appears by itself.
- Native review of the 369 existing Latvian texts (A6 workbook).

## B3. Release package (#40)

- Merge any time except between #38 and #39. It redeploys the same sites.
- CodeQL on #40: the medium alert "network data written to file" in `rest-checks.mjs` is what that script is for (it saves the export for `apply.ts`). It can be dismissed as *Won't fix*.

## B4. Known website follow-ups (after the freeze)

- IBK's volunteer form, configured separately, still lists the completed December 2026 events.
- Riga's register form shows Swedish grade names in English mode. Latvian mode is translated.
- Below 1280 px (small laptops, tablets in landscape), the desktop header is clipped on the right. It already was in production before this release.
- The region switch is only in the desktop header from 1800 px. The menus link the other region (Riga 2027, Sweden 2026), and the mobile menu always has it.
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
| #39 D1 | **200/200**, every enquiry route; rerun on f00c4ee (26 Dec) | tsc OK | OK |
| #108 C2 | **577 pass / 14 skipped** | lint 0 errors; tsc: same 12 errors as `main` | OK |
| #109 S1 | 555 / 14 | lint 0 errors | OK |
| #110 S2 | 555 / 14, also on Node 20 | lint 0 errors; tsc: same 12 as `main`; `vite.config.ts` 0 | OK (`build` and `build:dev`); dev server checked |
| #109 + #110 together | 555 / 14; `npm ci` OK; audit gate **passes**, 0 critical (rerun 26 Dec) | none | OK |
| #40 | `verify.ts` **21/21** on the revised update of production content; previews **38/38** (with production content, including the header at 1280–1920 px); enquiry replay 7/7; production checks on the replay all pass; **production REST checks exit 0**; **`verify-live` current 22/22** | none | none |

All runs were local worktrees of the PR branches, 21–26 December 2026. The only production access was read-only: public pages, and GET requests with the public key.
