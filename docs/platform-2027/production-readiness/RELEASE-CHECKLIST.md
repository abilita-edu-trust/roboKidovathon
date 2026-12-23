# vfi.iniac.se and riga.iniac.se for January 2027 outreach: release checklist

The single checklist for the release, as of **23 December 2026**:
- every pull request (PR);
- the order they depend on each other;
- the tests;
- the content updates still to do;
- what the organisers need to confirm.

Details are in [README.md](README.md).

**State today**
- All PRs are **drafts**. Nothing is merged or deployed.
- No production SQL has been run. No production Site CMS content has been changed. The subscription is unchanged.
- Supabase (project `qixtptnyiojeoehtzmal`) still answers **HTTP 402**. Everything that needs the database waits for it.

## 1. Pull requests

| Step | PR | Branch → base | What it does | Depends on | Deploys on merge |
|---|---|---|---|---|---|
| A | none | none | **Supabase service restored** by the owner ([owner checklist](../step-1/supabase-owner-checklist.md)). Handled separately. | none | none |
| B1 | [abilita-edu-trust/iniac#107](https://github.com/abilita-edu-trust/iniac/pull/107) | `fut-inno/close-completed-season` → `main` | Season closure, database. One migration adds per-city switches and changes nothing on its own. The 2026 season SQL is a separate, manual step. | A (to apply) | Admin Panel. The migration is applied with `supabase db push`, not by merging. |
| B2 | [abilita-edu-trust/roboKidovathon#37](https://github.com/abilita-edu-trust/roboKidovathon/pull/37) | `close-completed-season` → `main` | Season closure, websites. Closed forms and votes show as closed. | none (B1 first is better: see §2) | vfi, esk, vxo, riga, indiskbarnklubb.se |
| C1 | [abilita-edu-trust/roboKidovathon#38](https://github.com/abilita-edu-trust/roboKidovathon/pull/38) | `fi-2027/cms-builtin-sections` → `close-completed-season` (stacked) | Each site publishes its built-in sections at `/cms/builtin/<site>.json`, for the Site CMS. No visible change. | B2 | Same sites |
| D1 | [abilita-edu-trust/roboKidovathon#39](https://github.com/abilita-edu-trust/roboKidovathon/pull/39) | `fi-2027/vfi-riga` → `fi-2027/cms-builtin-sections` (stacked) | **vfi and Riga 2027**: Riga 2027, the 2026 season in Sweden, opportunities, events, enquiry routes. Built-in content only. | C1 | Same sites |
| C2 | [abilita-edu-trust/iniac#108](https://github.com/abilita-edu-trust/iniac/pull/108) | `fut-inno/site-cms-section-tools` → `main` | **Site CMS improvements**: meaningful section names, add missing built-in sections, reset one section (preview, confirmation, recovery), `events` path reserved. No migration. | none in code. *Add* and *Reset* need C1 live. | Admin Panel |
| S | [abilita-edu-trust/iniac#109](https://github.com/abilita-edu-trust/iniac/pull/109) | `security/cross-spawn-audit` → `main` | Security: `cross-spawn` 7.0.6 → 7.1.2, one lockfile entry | none | Admin Panel (no behaviour change) |
| DOCS | [abilita-edu-trust/roboKidovathon#40](https://github.com/abilita-edu-trust/roboKidovathon/pull/40) | `fi-2027/release-docs` → `main` | This release package: release document, Site CMS update instructions, read-only production checks, previews, test records | none | Docs only. roboKidovathon deploys on any push to `main`, so merging redeploys the same site. |
| D2 | none | none | **vfi and Riga Site CMS content**: done by hand in the Admin Panel ([cms-update/out/vfi.md](cms-update/out/vfi.md), [riga.md](cms-update/out/riga.md)) | A, C2 and D1 live | Saved content (one save per site) |

**Stacked PRs (#38, #39)**
- Merge #37, then #38, then #39, each with *Create a merge commit* (the repository's usual method).
- When a base branch is merged and deleted, GitHub moves the next PR's base to `main`.
- roboKidovathon's security checks run only on PRs to `main`, so #38 and #39 get them once retargeted.

## 2. Release order

```
A ──► B1 (merge, db push, then season SQL) ┄┄► B2 #37 ──► C1 #38 ──► D1 #39 ──┐
                                                                              ├──► D2 ──► Latvian review, media, results
A ──► C2 #108 (Add/Reset need C1 live) ───────────────────────────────────────┘
S #109 and DOCS: independent, any time
```

1. **A:** Supabase restored. Then run the read-only checks in [production-checks/](production-checks/) and report.
2. **B1 (#107):**
   - review and merge;
   - `supabase db push`;
   - agree the season SQL list with the organisers, run it and keep its before/after output.
3. **B2 (#37):** merge. B2 doesn't need B1: until B1 adds `fut_inno_city_status`, the sites treat every form as open.
4. **C1 (#38), then D1 (#39), back to back.** If C1 is live without D1, *Reset* would offer the 2026 built-in content.
5. **C2 (#108):** merge (Admin Panel).
6. **D2:**
   - export the production vfi and Riga content (read-only, [production-checks/](production-checks/));
   - rerun `apply.ts` and `verify.ts`;
   - an admin follows `vfi.md` and `riga.md` and saves each site once.
7. **Afterwards:**
   - the Latvian review;
   - approved media on vfi;
   - the 12 December results, when the organisers decide.

**Rollback**

| Step | Undo |
|---|---|
| B1 | `supabase/manual/fut_inno_close_completed_season_rollback.sql` (tested); the season SQL's own before/after output |
| B2, C1, D1, C2, S, DOCS | Revert the merge. Each is independent of the database. |
| D2 | *Restore* in the Site CMS History, or *Earlier version…* for one section |

## 3. Tests

| PR | Tests | Lint / types | Build | GitHub CI |
|---|---|---|---|---|
| #107 B1 | Database replay (PGlite, 153 migrations) **55/55**: migration, season SQL, rollback and re-apply. App suite 555 pass / 14 skipped. | lint 0 errors | OK | lint-and-build, rls-tests, secret scan, migration check: pass. Dependency audit: fails as on `main` since 7 Dec (see S). |
| #37 B2 | **154/154** | tsc OK | OK | CodeQL, Dependency audit, Secret scan: pass |
| #38 C1 | **176/176** | tsc OK | OK, contains `cms/builtin/*.json` and `.htaccess` | none yet: runs once retargeted to `main` |
| #39 D1 | **200/200**, including every enquiry route (form, city and validation) | tsc OK | OK | none yet: runs once retargeted to `main` |
| #108 C2 | **577 pass / 14 skipped** (70 files) | lint 0 errors; tsc 12 errors, the same 12 as `main` | OK | As #107: all pass except the Dependency audit (as on `main`) |
| #109 S | 555 pass / 14 skipped; `npm audit`: `cross-spawn` gone, 1 critical left (`vite`) | lint 0 errors | OK | All pass except the Dependency audit: still red because of `vite` (§7) |
| Release package | `verify.ts` **17/17**; previews **34/34**; enquiry RPC replay **7/7**; CMS demo 12 steps; production checks on the replay **all pass** | none | none | none |

All runs were local, 21–23 December 2026, on worktrees of the PR branches. The database was a local copy rebuilt from the migrations, never production.

## 4. Pending content updates

| Item | Where | Size | Waits for |
|---|---|---|---|
| Production export rerun: `apply.ts` and `verify.ts` on the real vfi and Riga content | [production-checks/](production-checks/) step 3 | none | A |
| **D2 vfi**: add *2026 season in Sweden*, *Riga 2027*, *Opportunities*; reset parts of the header, hero, partner logos and footer | [cms-update/out/vfi.md](cms-update/out/vfi.md) | 67 field changes | A, C2, D1 live, approval |
| **D2 Riga**: add the three sections; reset the header, hero (not the badge), partner logos, 4 of 14 programme parts and more | [cms-update/out/riga.md](cms-update/out/riga.md) | 710 field changes, most in the three new sections | A, C2, D1 live, approval |
| **Latvian native review** | [cms-update/out/latvian-review.csv](cms-update/out/latvian-review.csv) | 478 texts: 176 new drafts, 296 existing, 6 with no Latvian | A Latvian reviewer |
| **Approved media on vfi**: photos and videos marked *Approved to publish* | Site CMS, vfi season section | none | Organisers' approved media |
| **12 December 2026 results**: published in the Admin Panel; the winners link appears by itself | Admin Panel → results | none | Organisers' decision |
| Riga's saved "12–13 February" texts and Blix | Replaced by D2 | none | D2 |

## 5. Organiser confirmations

These are shown on the prepared sites now, using only confirmed facts. Please confirm or correct each:

| # | Fact | Shown as |
|---|---|---|
| 1 | Blix | vfi's "Robotics-Kit Partner"; **not** listed for Riga |
| 2 | Riga partners | **INIAC** (Programme & Pedagogy Partner) and **SkillSkolan** (Education & Technology Partner) only |
| 3 | SkillSkolan's role | "Education & Technology Partner" / "Utbildnings- och teknikpartner" / "Izglītības un tehnoloģiju partneris", on vfi and Riga |
| 4 | Winter Fest badge | Kept on the vfi and Riga heroes (vfi also keeps its first fact box) |
| 5 | Riga RoboKidovation | School-level event **6 February 2027, International School of Riga**; sessions at ISR on 20 and 27 January and 3 February 2027 (from Riga's saved content) |
| 6 | Kid InnoHack in Riga | Swedish format; dates, places and cost "to be announced" |
| 7 | University Grand Finale | "Under discussion"; no university, date or venue named |
| 8 | 2026 achievements | Labelled as events that took place **in Sweden**; no Swedish partner or venue shown as a Latvian one |
| 9 | Results | Hidden until published; publication timing is the organisers' decision |
| 10 | Season SQL list | Which forms and votes close per city (`supabase/manual/fut_inno_close_2026_season.sql`), to agree before it is run |
| 11 | MISV, 5 December 2026 | Its card summary includes Build & Play and the Kid InnoHack kickoff, as in the published programme |
| 12 | vfi site name | Stays "Västerås Future Innovators 2026" in the header and footer |

## 6. Approvals, in order

- [ ] **A:** Supabase service restored (subscription decision handled separately).
- [ ] Read-only production checks run and reported: [production-checks/](production-checks/) steps 1–3. Q1 all `ok`; no unexpected migrations.
- [ ] **B1 #107** approved and merged; `supabase db push`; season SQL list agreed, run and output kept.
- [ ] **B2 #37** merged. Check vfi, esk, vxo, riga and indiskbarnklubb.se.
- [ ] **C1 #38** and **D1 #39** merged back to back.
  - Check that `https://vfi.iniac.se/cms/builtin/vfi.json` and `https://riga.iniac.se/cms/builtin/riga.json` load (rerun `rest-checks.mjs`).
  - Check that the new sections show.
- [ ] **C2 #108** merged. The Site CMS for Riga lists the missing built-in sections.
- [ ] **D2** done per `vfi.md` and `riga.md`, one save per site. Check against the *final* previews. IBK, esk and vxo versions unchanged.
- [ ] Organiser confirmations (§5) answered.
- [ ] Latvian review applied.
- [ ] Approved media added on vfi.
- [ ] 12 December results published, when decided.
- [ ] **S #109** merged (independent).
- [ ] **DOCS** merged (independent; redeploys the same site).

## 7. Not in this release (separate decisions)

**Security, from the #109 investigation**
- The iniac Dependency audit stays red until `vite` is upgraded:
  - `vite` 5.4.21 is critical for its **dev server**, which `vite.config.ts` exposes on all interfaces (`host: "::"`);
  - the fix needs `vite` ≥ 6.4.6 together with `vitest` 3.x.
- High findings that each need a major upgrade:
  - `@modelcontextprotocol/sdk`, via `@lovable.dev/mcp-js` 0.20 → 3.7.2;
  - `react-router`;
  - `zod`.
- The committed `supabase/functions/mcp/index.ts` imports a local Windows path. Regenerate it before it is next deployed.
- roboKidovathon: no `cross-spawn`. Production audit: `axios` and `follow-redirects`, high; dev-only: `vite`, `vitest`, `tinypool`.

**Website follow-ups (from the release review)**
- IBK's volunteer form, configured separately, still lists the completed December 2026 events.
- Riga's register form shows Swedish grade names in English mode. Latvian mode is translated.
- Unapproved media in public content ([README §6](README.md)).
- Region and language controls are below 44 px (deferred platform-wide accessibility task).

**Supabase egress**
- The changes in [../step-1/supabase-402-recovery.md](../step-1/supabase-402-recovery.md) §3 that would stop a repeat, each for approval:
  - pictures load only when scrolled to;
  - uploads are shrunk;
  - videos are hosted outside Supabase.
