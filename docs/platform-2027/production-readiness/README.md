# vfi and Riga 2027: production readiness (local, for approval)

Prepared 22 December 2026; updated 23 and 26 December 2026. **Nothing here is live.**
- The branches are pushed and open as **draft PRs** for review. Nothing is merged or deployed.
- No production SQL has been run.
- No production Site CMS content has been changed.

**The go-live checklist** is [GO-LIVE-CHECKLIST.md](GO-LIVE-CHECKLIST.md). It covers:
- the merge order;
- CI after retargeting;
- database checks;
- backups and rollback;
- the CMS update;
- the Latvian review;
- media and results;
- desktop and mobile verification;
- what is mandatory and what is optional.

**Production checks, 26 December 2026** (Supabase back, read-only): [production-checks/RESULTS-2026-12-26.md](production-checks/RESULTS-2026-12-26.md).

**Controlled release, 26 December 2026.** The organisers' decisions of that day are in the go-live checklist (A2). For the release:
- [SUPABASE-OWNER-ACTIONS.md](SUPABASE-OWNER-ACTIONS.md): the exact Q1–Q6 queries, with dashboard steps and expected results; the GitHub integration check; the `mcp` function check; backups.
- [SEASON-CLOSURE-LIST.md](SEASON-CLOSURE-LIST.md): what the season SQL closes and what stays open, per city, for final approval.
- [cms-update/out-production/](cms-update/out-production/): the revised Site CMS update, which keeps production edits:
  - every change categorised ([changes-review.md](cms-update/out-production/changes-review.md));
  - the Latvian review workbook ([latvian-review.xlsx](cms-update/out-production/latvian-review.xlsx)).

Every result below comes from local worktrees, and the database is a local copy rebuilt from the SkillSkolan migrations.

The VFI and Riga direction was accepted on 22 December 2026 ([../vfi-riga/README.md](../vfi-riga/README.md)). This page covers what is needed to release it:
1. the Site CMS tools;
2. the Site CMS update for the saved vfi and Riga content;
3. programme facts;
4. enquiry routes;
5. shared content;
6. Latvian review;
7. previews, the CMS demonstration, test results, the release order and the checklist.

No other website redesign was started.

## 1. The changes, as separate reviewable branches

| # | Change | Repository · branch | Commits | Based on | Production effect |
|---|---|---|---|---|---|
| A | **Supabase 402 recovery** | none: the owner acts in the Supabase dashboard ([owner checklist](../step-1/supabase-owner-checklist.md); details in [../step-1/supabase-402-recovery.md](../step-1/supabase-402-recovery.md)). Still 402 on 23 December 2026. | none | none | Database API and sign-in work again |
| B1 | **Season closure: database** | SkillSkolan (now `abilita-edu-trust/iniac`) · `fut-inno/close-completed-season` · **draft PR #107** (opened 23 December 2026) | `f630ae42`, `12b585d7` | origin/main `b4c1f75e` | One migration (new per-city switches; on its own it changes nothing). The season SQL is run by hand after approval. |
| B2 | **Season closure: websites** | roboKidovathon · `close-completed-season` · **draft PR #37** | `e729598`, `1c268eb`, `03bbaaa` | origin/main `7a71a66` | Closed forms and votes are shown as closed |
| C1 | **Site CMS: the website publishes its built-in sections** | roboKidovathon · `fi-2027/cms-builtin-sections` · **draft PR #38** (stacked on #37) | `cfe6c9f` | B2 | Adds `/cms/builtin/<site>.json` on every site domain; no visible change |
| C2 | **Site CMS: section tools** | SkillSkolan · `fut-inno/site-cms-section-tools` · **draft PR iniac#108** | `7c5c9ab0` | origin/main `b4c1f75e` | Admin Panel only: section names, add missing sections, reset one section, put one section back, `events` reserved. No migration. |
| D1 | **vfi and Riga websites** | roboKidovathon · `fi-2027/vfi-riga` · **draft PR #39** (stacked on #38) | `2cd549f`, `31c3eec`, `cff5fd9`, `2ec7ba4`, `4e16a05`, `5d98abc` | C1 | New sections and content in code (built-in) |
| D2 | **vfi and Riga Site CMS content** | none: done by hand in the Admin Panel ([cms-update/](cms-update/)) | none | D1 and C2 live | The saved content gets the 2027 texts |
| S | **Security: `cross-spawn`** (independent) | SkillSkolan · `security/cross-spawn-audit` · **draft PR iniac#109** | `eaa62798` | origin/main `b4c1f75e` | One lockfile entry; no behaviour change on Linux or macOS |

Docs (this folder, `vfi-riga/`, `step-1/`): roboKidovathon · `fi-2027/release-docs` · **draft PR #40**, docs only, to `main`. Merging it redeploys the same site, because roboKidovathon deploys on every push to `main`.

### Dependencies

```
A ──► B1 (migration, then season SQL) ┄┄► B2 ──► C1 ──► D1 ──┐
                                                             ├──► D2 ──► Latvian review, approved media, results
A ──► C2 (needs C1 live for Add and Reset) ──────────────────┘
```

- **A blocks** everything that uses the database:
  - B1;
  - every Site CMS save;
  - form submissions;
  - the websites reading saved content (until then they show built-in content).
- **B2 doesn't need B1** (dotted arrow). Until B1's migration adds `fut_inno_city_status`, the sites treat every form as open; forms show as closed once B1's season SQL has run. Release B1 first so that the closure shows at once.
- **C1 needs B2:** C1 is stacked on B2.
- **D1 needs C1:** D1 is stacked on C1. Merging D1 also brings in C1.
- **C2 is code-independent** of all the roboKidovathon branches, and B1 and C2 don't touch the same files. Without C1 live, *Add* and *Reset* show "The website doesn't publish built-in content for … yet". Section names and the reserved `events` address work at once.
- **D2 needs D1 live**, so that `/cms/builtin/<site>.json` holds the 2027 content, and **C2 live**, for the tools.
- **C1 and D1 should go live together** or in quick succession. If C1 alone is live, *Reset* would offer the 2026 built-in content. roboKidovathon deploys when main changes, so merge D1 straight after C1.

### Release order

1. **A:** the Supabase owner restores service and fixes the egress overrun. Then run the read-only checks in [production-checks/](production-checks/) and report.
2. **B1:** review and merge draft PR #107 (abilita-edu-trust/iniac), then apply the migration (`supabase db push`). Agree the list in `supabase/manual/fut_inno_close_2026_season.sql` with the organisers, then run it in the SQL editor and keep its before/after output (it is the undo).
3. **B2:** merge #37 (`close-completed-season`). It deploys to vfi, esk, vxo, riga and IBK.
4. **C1, then D1:** merge #38 (`fi-2027/cms-builtin-sections`), then #39 (`fi-2027/vfi-riga`), each with *Create a merge commit*. GitHub moves each stacked PR's base to `main` when its base branch is merged and deleted.
   - The new sections appear at once, from the built-in content.
   - Riga still shows its saved "12–13 February" texts and Blix until step 6.
5. **C2:** merge iniac#108 (`fut-inno/site-cms-section-tools`, Admin Panel deploy).
6. **D2:**
   - export the vfi and Riga rows of `fut_inno_site_content` (read-only: `production-checks/rest-checks.mjs`);
   - rerun `apply.ts` and `verify.ts` on the export;
   - an admin follows `vfi.md` and `riga.md` in the Admin Panel and saves each site once.
7. **Afterwards:**
   - apply the Latvian review;
   - add approved photos and videos on vfi;
   - publish the 12 December results in the Admin Panel. The "See the winners" link appears by itself.

Each step can be undone on its own:
- **B1:** the undo in the season SQL file; the rollback is tested.
- **B2, C1, D1:** revert the merge.
- **C2:** revert the merge.
- **D2:** *Restore* in the Site CMS History, or *Earlier version…* for a single section.

## 2. Site CMS improvements (C1 and C2)

All four asked-for changes are built in the existing Site CMS. There is no new CMS, no new table and no migration.

| Asked for | Built | Where |
|---|---|---|
| Meaningful names for the new sections | "2026 season in Sweden (events and photos)", "Riga 2027 (planned events and programmes)", "Opportunities (schools, universities, sponsors, mentors)". Hints on the season section: photos are edited on vfi only, need *Approved to publish*, and saved content is public. | SkillSkolan `src/lib/siteCms.ts` |
| Add missing built-in sections | A list, *Built-in sections not in the saved content*, with **Add** buttons. The section goes where the website already shows it, so adding it doesn't change the site. | `FutInnoSiteCms.tsx`, `src/lib/siteCmsBuiltin.ts` |
| Reset one section to its built-in content | See *Reset to built-in…* below. | `SectionTools.tsx` |
| Before-and-after preview, explicit confirmation, recover previous content | The preview and confirmation are in the reset dialog. Recovery: **Undo** before saving, *Earlier version…* for one section, and History *Restore* for the whole site. | same |
| No whole-site reset, no overwriting unrelated content | Every tool works on one section. Other sections, their order and visibility, and other sites are never touched. | tests in `tests/site-cms-builtin.test.ts` |
| Reserve the events page path | `events` joins `register`, `ideas`, `guardian` and `privacy`. A page named "Events" gets `events-page`, and typing `events` is refused. | `RESERVED_PATHS` |

**Reset to built-in…** works like this:
- **Parts.** The section is split into parts (for example Badge, Intro, Event cards). Each part has a tick box and its number of changes.
- **Preview.** Field by field, each part shows *Now* and *After* in both languages, with image thumbnails.
- **What it keeps.** It keeps your own uploaded or linked images and videos, and your wording where the English is the same.
- **Confirmation.** The button stays off until you tick *"I have checked the changes above…"*.
- **Change log.** It records, for example, "Hero (top banner): reset to built-in content (6 of 7 parts)".

**Where the built-in content comes from.** The Admin Panel reads it from the website itself, at `https://<site>/cms/builtin/<site>.json`. It is generated from the website code (`npm run cms:builtin`), and a test fails if the file and the code differ. Texts are normalised to each site's two languages (vfi en/sv, Riga en/lv), so the editor keeps working.

**Demonstration:** [cms-demo/](cms-demo/), 12 screenshots made with `demo.mjs`. The Admin Panel ran against a stub database with Riga's and vfi's saved content.

| Step | Screenshot |
|---|---|
| Riga: the three missing sections with **Add** | `01` |
| Added "Riga 2027": Undo banner, change log in the save bar | `02` |
| Reset the hero: options, parts, change counts | `03` |
| Before-and-after, field by field; the Winter Fest badge part kept | `04` |
| Explicit confirmation | `05` |
| After the reset: "reset to built-in content (6 of 7 parts)", Undo | `06` |
| Undo puts the hero back | `07` |
| *Earlier version…*: v4 picked, 3 fields previewed, confirm, "Put this section back" | `08` |
| A page named "Events" → `events-page`; typing `events` is refused, and Save stays off | `09` |
| Saved: version 7 in the History; every earlier version can still be restored | `10` |
| vfi: the same three sections can be added | `11` |
| IBK, on the same city page: nothing missing, untouched | `12` |

The dates and "by INIAC" in the screenshots come from the rebuilt database, not production.

## 3. VFI and Riga Site CMS update (D2)

[cms-update/](cms-update/) holds the update as a reviewed package that is run in the Admin Panel by hand:
- [actions.json](cms-update/actions.json): what to do per site and section, and why;
- [out/vfi.md](cms-update/out/vfi.md) and [out/riga.md](cms-update/out/riga.md): click-by-click instructions with every field change;
- `out/*.updated.json`: the content as it will be after the update;
- `out/*.changes.json`;
- [out/verify.json](cms-update/out/verify.json).

`apply.ts` runs the Admin Panel's own code on a copy of the saved content. `verify.ts` renders the result with the website's own code and checks it.

**Production content, 26 December 2026.** Both sites had been saved since this package was prepared: vfi is now at version 45 and Riga at 10.
- **First rerun** of the prepared plan on the production export: 59 vfi and 715 Riga field changes.
  - Riga's 715 were mostly in *Audience Journeys* (542), not in the new sections.
  - Resetting them would have replaced the editors' Young Future InnoHack programme, including their Latvian.
- **Revised plan** (organiser decisions of 26 December): `actions.json` now edits single fields where editors changed a part, instead of resetting it.
  - Each edit names production's current value, and `apply.ts` refuses it if that value has changed ("Not decided").
  - **vfi: 58 field changes. Riga: 82.** Each site also gets the three added sections.
  - `verify.ts`: **21/21**.
- **[out-production/](cms-update/out-production/) replaces the `out/` instructions.** It holds `vfi.md`, `riga.md`, `verify.json`, every change categorised in `changes-review.md`/`.csv`, and the Latvian workbook.
- `classify.mjs` makes the categories: navigation and configuration, translations, customised content replaced, outdated information corrected, new content.
- The table below describes the prepared run on the local copy (`out/`).

| Site | Steps | Fields changed | What is kept on purpose |
|---|---|---|---|
| vfi (saved version 13) | Add season, Riga 2027 and opportunities. Reset parts of the header, hero, partner logos and footer. | 67 | **Hero:** the first fact box and the Winter Fest badge (organiser's choice). **Menu:** the Contact link `/ibk#contact`. **Footer:** audience, two programme links, organiser links, `contact@robokidovation.se` and the compliance line. **Programme sections:** all of them, exactly as saved. |
| Riga (saved version 6) | Add Riga 2027, the season and opportunities. Reset the header, hero (not the badge), partner logos, 4 of 14 programme parts, meet-us kinds, journey programmes, dates and audiences, the teams eyebrow and the footer. | 710 (most of them in the three added sections) | **Hero:** the Winter Fest badge part. **Programme section:** Riga's own RoboKidovation timeline (ISR sessions 20 and 27 January and 3 February 2027) and its legacy fields. **Journey:** the rules button. **Hidden sections:** fees (Swedish SEK) and read-more stay hidden. |

**Saved content and new regions:**
- The update works on today's saved content, and the new sections also work with none. A test adds a region the way a new one would be added (`tallinn`) and checks its links.
- New regional sites get the sections from their built-in content and can *Add* them in the Site CMS.

**Results of `verify.ts`: 17/17 checks pass.** Before → after:
- Riga, EN and LV: no Swedish venues, dates, prices or curriculum outside the Swedish journey (0 → 0).
- Riga: "12–13 February" in 9 places → 0.
- Riga: 6 February 2027 at the International School of Riga is kept.
- Riga: the University Grand Finale is shown as under discussion.
- Riga partners: INIAC and SkillSkolan only.
- Every enquiry link goes to `/riga/register?tab=…`.
- The Swedish journey is labelled "in Sweden".
- vfi: programme sections unchanged; hero "SEASON COMPLETED"; footer email kept; SkillSkolan's role is correct; no gallery item public until approved.

**Before going live:** the saved content used here was rebuilt from the migrations. Edits made in the Admin Panel since then are not in it. Export the two production rows (read-only, with [production-checks/rest-checks.mjs](production-checks/)) and rerun the package:

```
cd <SkillSkolan, fut-inno/site-cms-section-tools> && npx vite-node <this folder>/cms-update/apply.ts <export-dir> <roboKidovathon fi-2027/vfi-riga>/public/cms/builtin <out-dir>
cd <roboKidovathon, fi-2027/vfi-riga>           && npx vite-node <this folder>/cms-update/verify.ts <export-dir> <out-dir> <out-dir>/verify.json
```

`apply.ts` stops with "Not decided" if the export has a part that `actions.json` doesn't cover. The instructions are then reviewed again before anyone saves.

## 4. Programme and event information

| Fact | On the sites | Source |
|---|---|---|
| RoboKidovation school-level event, **6 February 2027, International School of Riga** | Planned | Riga's existing configuration |
| Riga's RoboKidovation sessions at ISR on 20 and 27 January and 3 February 2027 | Kept from Riga's saved content | Saved content |
| Kid InnoHack in Riga | Uses the Swedish format: kickoff, three online checkpoints, final, teams of four. Dates, places and cost "to be announced". Riga's adaptations: no Swedish curriculum (Lgr22) or SEK. | Swedish programme; `rigaLocalise.ts` |
| University Grand Finale | **Under discussion.** No university, date or venue is named. | Plan |
| Riga partners | **INIAC** (Programme & Pedagogy Partner) and **SkillSkolan** (Education & Technology Partner) | Confirmed partners only |
| SkillSkolan | "Education & Technology Partner" / "Utbildnings- och teknikpartner" / "Izglītības un tehnoloģiju partneris", on vfi and Riga alike | As asked |
| Results | Shown only once published in the Admin Panel; the winners link stays hidden until then | `fut_inno_hackathon_results` |

## 5. Customer journeys: enquiry routes

All enquiries use the existing forms and RPCs. No form or backend was added.

| Who | vfi opens | Riga opens | Form · RPC | Filed under |
|---|---|---|---|---|
| Schools | `/register?tab=workshop` | `/riga/register?tab=workshop` (also Riga 2027's "Book a school workshop") | School booking · `submit_fut_inno_registration` | Västerås / Riga |
| Schools, Riga competition | none (closed for Västerås) | `/riga/register?tab=competition` | Competition · same RPC | Riga |
| Universities, sponsors | `/register?tab=partner` | `/riga/register?tab=partner` | Partner · `submit_fut_inno_partner` | Västerås / Riga |
| Industry and mentors | `/register?tab=mentor` | `/riga/register?tab=mentor` | Mentor · `submit_vfi_volunteer` | Västerås / Riga |

Riga's links on vfi (the Riga 2027 section and Riga's events) open Riga's forms and are filed under Riga.

**How this was checked:**
1. **Website test** (`src/pages/register/enquiry-routes.test.ts`). It follows every opportunities, Riga 2027 and Riga event link through the real register flow, fills in what each form asks for, and passes the form's own checks. It then checks the form and the `city_slug` sent.
2. **Database replay** ([tools/enquiry_rpc.mjs](tools/enquiry_rpc.mjs)). The same payloads were sent to the RPCs of the database rebuilt from the migrations. All 7 were accepted and stored under the right city's `city_id` ([tools/enquiry_rpc.result.txt](tools/enquiry_rpc.result.txt)).
3. **Browser.** The final previews click every button (§7).

**Fixed during this check** (`4e16a05`). vfi's mentor and volunteer form stays open after the season, but it still offered "Robo-Sprint City Final (5 December 2026)" and "Future InnoHack (5–12 December 2026)". vfi now offers only "In-school workshops & demos" and "Any VFI event", with the same stored values for the Admin filters. Riga already had its own option ("Riga Future Innovators events").

## 6. Shared content

| Content | Kept once in | Shown on | Rules |
|---|---|---|---|
| The three Swedish 2026 events | Website code (`src/content/network.ts`) | vfi, and Riga's "Our Swedish journey" | On Riga every card carries "Took place in Sweden". The section is titled "Future Innovators 2026 in Sweden". |
| Photos and videos | **vfi's** Site CMS, *2026 season in Sweden* → Highlights | vfi, and Riga (read from vfi's saved content; Riga's own list is not used) | Shown only when *Approved to publish* is on and the item has a photo or video. Shown on Riga only while vfi shows its season section. Tested in `sharedHighlights` (`5d98abc`). |
| Winners | Admin Panel, Hackathon → publish results | Each city's own winners only (Riga shows Riga's) | Only the published snapshot: track, rank, team and school. No pupils' names. |
| Ideas and final votes | Admin Panel (idea review) | vfi `/ideas`, linked from the Swedish event cards | Only approved ideas: reviewed public title, problem, solution, image, school, votes. No pupil names or contact details. |

**Privacy (please read before adding media):**
- **Approval controls display only.** Saved Site CMS content is public data: the websites read it without signing in, and anyone can read the stored JSON.
- **Media files are public too.** Uploaded files are in a public storage bucket, so an item that is not approved is not shown on the sites, but its address and caption can still be read.
- **What to upload.** Upload only media with consent for everyone shown, and never pupils' names. The Site CMS says this next to the field.
- **Why not stricter.** Keeping unapproved items out of the public row would need a database change, which was out of scope.

## 7. Final local previews

[previews/](previews/), made with `preview.mjs`. It uses the real apps and the saved content rebuilt from the migrations, with the step-1 closure settings. Three states:

| State | What | Files |
|---|---|---|
| current | Today's code and today's saved content | `*-current-desktop.jpg` |
| release | New code (D1), saved content not yet updated | `*-release-desktop.jpg` |
| final | New code with the Site CMS update (D2), plus three labelled PLACEHOLDER media items on vfi: two approved, one not | `*-final-desktop.jpg`, `*-final-mobile.jpg` |

**Rerun on 26 December with the real production content (vfi 45, Riga 10) and the revised update: 38/38 checks pass** ([previews/checks.json](previews/checks.json)). The screenshots in [previews/](previews/) are from that run. It also found the header problem fixed in #39 (f00c4ee): see the go-live checklist, A9. The checks:
- Riga EN and LV: no Swedish venues, partners, dates, prices or curriculum outside the Swedish journey; no "12–13 February"; 6 February 2027 at ISR; University Grand Finale under discussion; the Swedish journey labelled.
- Section order on vfi and Riga.
- Approved placeholders shown on both sites; the unapproved one appears nowhere; no winners link before results.
- Every enquiry button opens the right region's form; the mentor forms offer only current events.
- vfi EN/SV and Riga EN/LV only; no Swedish words in Riga's Latvian.
- No sideways scrolling, desktop or mobile.
- The desktop header (menu, language switch, register button) fits from 1280 to 1920 px, vfi in English and Swedish, Riga in English and Latvian.

`preview.mjs` closes the voting popup (it opens after 6 seconds) and turns off smooth scrolling for the button checks, so each click lands on the button it means.

In the *release* state (new code, saved content not yet updated), Riga still shows "12–13 February" 7 times and Blix. That is why D2 should follow D1 closely.

## 8. Latvian for native review

**For the release (revised update on production content):** [cms-update/out-production/latvian-review.xlsx](cms-update/out-production/latvian-review.xlsx), also as [CSV](cms-update/out-production/latvian-review.csv). One bilingual workbook, with the English source next to each Latvian text: **447** texts.

| Status | Count | Sheet |
|---|---|---|
| New drafts in this release | **68** | *New Latvian* (mandatory review) |
| No Latvian: six measurements, and four names in the editors' content | **10** | *No Latvian* (mandatory: add Latvian or accept English) |
| Existing | 369 | *Existing (optional)* |

The reviewer picks *OK* or *Change* (or *Keep English* / *Add Latvian*) and fills in the yellow cells. The *Where it is edited* column says where each correction goes: the Site CMS for saved texts, or `src/translations/lv.ts` for code texts. Seven rows are the editors' own Latvian with only a date or the Blix clause changed; they are marked.

**Why the counts are lower than in the first plan** (176 new, 6 missing, 478 in all; [cms-update/out/latvian-review.csv](cms-update/out/latvian-review.csv)): the revised update keeps the editors' Riga content, with its Latvian, instead of replacing it. The 4 extra texts with no Latvian are in that kept content.

## 9. Test results (22 December 2026)

| Branch | Tests | Type check | Build | Other |
|---|---|---|---|---|
| SkillSkolan `fut-inno/close-completed-season` | Database replay (PGlite, 153 migrations): **55/55 pass**, covering the migration, the season SQL, the rollback and its re-apply ([tools/test_step1.result.txt](tools/test_step1.result.txt)) | not applicable (SQL only) | not applicable | none |
| roboKidovathon `close-completed-season` (`03bbaaa`) | **154/154** (20 files) | OK | OK | none |
| roboKidovathon `fi-2027/cms-builtin-sections` (`cfe6c9f`) | **176/176** (21 files) | OK | OK | The build contains `cms/builtin/*.json` and `.htaccess` |
| SkillSkolan `fut-inno/site-cms-section-tools` (`7c5c9ab0`) | **577 pass**, 14 skipped (70 files) | 12 errors, all already on origin/main in 5 unrelated files | OK | ESLint clean on the changed files |
| roboKidovathon `fi-2027/vfi-riga` (`5d98abc`) | **200/200** (23 files) | OK | OK | none |
| Site CMS update package | `verify.ts` **17/17** (prepared); **21/21** (revised, on production content, 26 Dec) | none | none | none |
| Final previews | **34/34** (prepared); **38/38** (production content, revised update, header fix, 26 Dec) | none | none | none |
| roboKidovathon `fi-2027/vfi-riga` header fix (`f00c4ee`, 26 Dec) | **200/200** | OK | OK | Header fits 1280–1920 px in EN, SV, LV |
| Enquiry RPC replay | **7/7** stored under the right city | none | none | none |

## 10. Go-live checklist

The checklist is in one place: [GO-LIVE-CHECKLIST.md](GO-LIVE-CHECKLIST.md).

**Part A, mandatory for launch:**
- merge order and dependencies;
- CI after each stacked PR is retargeted;
- production database checks;
- backups and rollback;
- the vfi and Riga Site CMS update;
- the Latvian review;
- media and results;
- desktop and mobile verification;
- go/no-go.

**Part B, optional:** security upgrades, content when ready, known follow-ups.

The read-only production checks are in [production-checks/](production-checks/), with the 26 December results.

## 11. Files

| Path | Contents |
|---|---|
| `GO-LIVE-CHECKLIST.md` | The single go-live checklist, with the release sequence |
| `SUPABASE-OWNER-ACTIONS.md` | For the Supabase owner: Q1–Q6 with dashboard steps and expected results, the GitHub integration, the `mcp` function, backups, release-day steps |
| `SEASON-CLOSURE-LIST.md` | What the season SQL closes and keeps open, per city, for approval |
| `production-checks/` | Read-only production checks: `rest-checks.mjs` (anon key, GET only), `readonly-checks.sql` (SQL Editor), `verify-live.mjs` (desktop and mobile check of the live sites), `test-on-replay.mjs` and its result. The 26 December results: `RESULTS-2026-12-26.md`, `rest-checks.2026-12-26.json`, `verify-live.current.2026-12-26.json`. |
| `cms-update/` | `actions.json`; `apply.ts`, `verify.ts` and `latvian-sheet.ts`; `out/` with the instructions, changes, updated content, checks and the Latvian sheet (prepared from the local copy); `classify.mjs` (categorises every change); `out-production/` from the production content of 26 December, **which the D2 update follows**: `vfi.md`, `riga.md`, `verify.json`, `changes-review.md`/`.csv`, `latvian-review.xlsx`/`.csv` |
| `cms-demo/` | `demo.mjs`, 12 screenshots and `demo.json` (what each step showed) |
| `previews/` | `preview.mjs`, screenshots and `checks.json` |
| `tools/` | Rebuild the saved content (`cms_docs.mjs`), the Admin reference rows (`admin_rows.mjs`) and the enquiry RPC replay (`enquiry_rpc.mjs` with its payloads). They use `../step-1/db-test/chain.mjs`; run `npm install` in `../step-1/db-test` first. |
