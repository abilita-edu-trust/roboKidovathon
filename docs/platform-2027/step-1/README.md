# Step 1: close the completed 2026 season

Status on 21 December 2026: both branches are pushed and ready for draft PR review. Nothing is merged, deployed or applied, and no SQL has been run on production.

| Repo | Branch | Draft PR description |
|---|---|---|
| abilita-edu-trust/iniac (SkillSkolan) | `fut-inno/close-completed-season` | [pr-iniac.md](pr-iniac.md) |
| abilita-edu-trust/roboKidovathon | `close-completed-season` | [pr-robokidovathon.md](pr-robokidovathon.md) |

To open them as drafts: https://github.com/abilita-edu-trust/iniac/compare/main...fut-inno/close-completed-season and https://github.com/abilita-edu-trust/roboKidovathon/compare/main...close-completed-season (choose "Create draft pull request").

## Readiness before anything touches production

| Check | Status |
|---|---|
| Supabase 402 restriction lifted | **No.** On 21 December 2026 the API and sign-in answered `402 exceed_cached_egress_quota` ("upgrade the plan or remove spend caps"). Storage answered 200. This also means the live sites currently show built-in content and can't take registrations. Owner steps, cost and the egress cause: [supabase-402-recovery.md](supabase-402-recovery.md). |
| Migration and rollback tested on a non-production database | **Yes**, on a local PGlite copy of the full migration history: 55/55 checks ([db-test/](db-test/), [result](db-test/result-2026-12-21.txt)). Not tested on a Supabase branch database or a production copy; production may differ from the replayed history (two known column differences are noted in `db-test/chain.mjs`). |
| Closed forms refused by the database, not only hidden | **Yes** (tested): registrations, ideas, votes, Kid and Young InnoHack, Winter Splash (including the test address). |
| Pre-apply check on production (`registrations_open` per city) | To do, once the 402 is lifted. The query is in the migration header. |
| CMS changes agreed | To do: [content-audit-and-cms-changes.md](content-audit-and-cms-changes.md), a site-by-site Site CMS checklist (no content migration) with the hardcoded items listed separately |
| Organiser facts (Eskilstuna May 2027, Växjö, results, media, 2027 dates) | To do: section 6 of the content list |

## Order once approved

1. Lift the 402 restriction; run the pre-apply check.
2. Merge the iniac PR and apply the migration (`supabase db push`). Nothing closes yet.
3. Run `supabase/manual/fut_inno_close_2026_season.sql`; keep its before-and-after table.
4. Make the CMS changes.
5. Merge the roboKidovathon PR (this deploys the sites). Steps 2 and 5 can happen in either order.

Undo: `supabase/manual/fut_inno_close_completed_season_rollback.sql`, plus the switch values from the step 3 table.

## Rerunning the database test

```
cd db-test && npm install && npm test
```

It replays `SkillSkolan-platform-review/supabase/migrations` into an in-memory database, then runs the real migration, season SQL and rollback files. It needs no network access and no credentials.
