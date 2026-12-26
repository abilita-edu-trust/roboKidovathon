# Supabase owner: actions before the release

For the Supabase project owner. **Everything in sections 1 to 4 is read-only.** Nothing there changes production data, settings, functions or the subscription. Section 5 lists the later steps that do change production; each needs its own approval.

Please send us the result of each step: a screenshot, or the rows copied from the result grid. It takes about 20 minutes.

| # | What | Where in the dashboard | Changes anything? |
|---|---|---|---|
| 1 | Q1–Q6 read-only queries | SQL Editor | No |
| 2 | GitHub integration: is "Deploy to production" on? | Project Settings → Integrations | No (just look) |
| 3 | The `mcp` Edge Function: deployed? when? used? | Edge Functions | No (just look) |
| 4 | Backups | Database → Backups, and the Supabase CLI | No |
| 5 | Release-day steps | See the go-live checklist | **Yes, each needs approval** |

---

## 1. Run Q1–Q6 in the SQL Editor

**How (the same for each query):**

1. Go to https://supabase.com/dashboard and open the project **qixtptnyiojeoehtzmal**.
2. In the left sidebar, click **SQL Editor**.
3. Click **+ New query** (sometimes labelled *New snippet*). You get an empty editor.
4. Copy **one** query below, from its first `--` line to its last line. On GitHub, the copy button at the top right of each grey box copies it whole. Paste it into the editor.
5. Make sure **no text is selected** in the editor. If some text is selected, only that part runs.
6. Click **Run** (bottom right), or press Ctrl+Enter (Cmd+Enter on a Mac).
7. Compare the result with **Expected** under the query. Then take a screenshot of the result, or use *Export* / *Copy* above the result grid. Send it to us.
8. Start the next query in a **new** query tab (step 3). Each query is self-contained; the editor shows only the last result.

**Safe to run:** every query is a plain `SELECT`. It reads and doesn't change anything. If the dashboard ever warns about a *destructive operation*, you pasted something else: click *Cancel* and tell us. Leave the role selector next to *Run* as it is.

The same queries are in [production-checks/readonly-checks.sql](production-checks/readonly-checks.sql). Each was tested on a local copy of the database rebuilt from the migrations ([production-checks/test-on-replay.result.txt](production-checks/test-on-replay.result.txt)).

### Q1. Is production compatible with the release?

```sql
-- ── Q1. Is production compatible with the release? ───────────────────────────────────────────────────────────────
-- One row per check. ok = false needs a look before anything is merged or pushed.
WITH
cols(tbl, col) AS (VALUES
  ('fut_inno_sites', 'site'), ('fut_inno_sites', 'city_id'), ('fut_inno_sites', 'name'), ('fut_inno_sites', 'url'),
  ('fut_inno_site_content', 'site'), ('fut_inno_site_content', 'content'), ('fut_inno_site_content', 'version'),
  ('fut_inno_site_content', 'updated_at'), ('fut_inno_site_content', 'updated_by'),
  ('fut_inno_site_versions', 'site'), ('fut_inno_site_versions', 'version'), ('fut_inno_site_versions', 'content'),
  ('fut_inno_site_versions', 'summary'), ('fut_inno_site_versions', 'saved_by_name'), ('fut_inno_site_versions', 'saved_at'),
  ('fut_inno_site_versions', 'restored_from'),
  ('fut_inno_cities', 'slug'), ('fut_inno_cities', 'country_id'), ('fut_inno_cities', 'is_active'),
  ('fut_inno_cities', 'registrations_open'), ('fut_inno_countries', 'slug'),
  ('idea_submissions', 'country_slug'), ('idea_submissions', 'city_slug'), ('idea_submissions', 'votes_count')
),
fns(n, area, sig, visitors) AS (VALUES
  (1, 'Site CMS (C2, D2)',   'public.fut_inno_save_site_content(text,json,integer,text)', false),
  (2, 'Site CMS (C2, D2)',   'public.fut_inno_restore_site_content(text,integer,integer)', false),
  (3, 'Enquiries (D1)',      'public.submit_fut_inno_registration(jsonb)', true),
  (4, 'Enquiries (D1)',      'public.submit_fut_inno_partner(jsonb)', true),
  (5, 'Enquiries (D1)',      'public.submit_vfi_volunteer(jsonb)', true),
  (6, 'Season closure (B1)', 'public.submit_kid_idea(jsonb)', true),
  (7, 'Season closure (B1)', 'public.vote_for_idea(uuid,text)', true),
  (8, 'Season closure (B1)', 'public.fut_inno_public_ideas()', true),
  (9, 'Season closure (B1)', 'public.fut_inno_idea_is_public(public.idea_submissions)', false),
  (10, 'Results (D1)',       'public.fut_inno_hackathon_results(text,text)', true)
),
-- The exact text 20261221100000_fut_inno_close_completed_season.sql patches; the marker means it is already patched.
patch(n, fn, sig, marker, anchor) AS (VALUES
  (1, 'submit_fut_inno_registration', 'public.submit_fut_inno_registration(jsonb)', 'registration_closed_forms',
      E'  IF v_city IS NULL THEN\n'
   || E'    SELECT id INTO v_city FROM public.fut_inno_cities WHERE slug = ''vasteras'' LIMIT 1;\n'
   || E'  END IF;\n'),
  (2, 'submit_kid_idea', 'public.submit_kid_idea(jsonb)', 'registration_closed_forms',
      E'  IF v_city_code IS NULL THEN v_city_code := ''VAST''; END IF;\n'),
  (3, 'vote_for_idea', 'public.vote_for_idea(uuid,text)', 'idea_voting_open',
      E'  IF v_public IS NOT TRUE THEN\n'
   || E'    RAISE EXCEPTION ''This idea is not open for voting.'';\n'
   || E'  END IF;\n')
),
b1 AS (
  SELECT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'fut_inno_cities' AND column_name = 'idea_voting_open') AS has_cols,
         to_regprocedure('public.fut_inno_city_status(text,text)') IS NOT NULL AS has_status
),
site_cities AS (
  SELECT s.site, s.url, co.slug AS country, ci.slug AS city, ci.is_active, ci.registrations_open
  FROM public.fut_inno_sites s
  LEFT JOIN public.fut_inno_cities ci ON ci.id = s.city_id
  LEFT JOIN public.fut_inno_countries co ON co.id = ci.country_id
),
checks AS (
  SELECT 10 AS n, 'Tables' AS area, 'Columns the release reads and writes' AS check_name, 'all present' AS expected,
         coalesce('MISSING: ' || string_agg(c.tbl || '.' || c.col, ', '), 'all present') AS found,
         count(*) = 0 AS ok
  FROM cols c
  WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns i
                     WHERE i.table_schema = 'public' AND i.table_name = c.tbl AND i.column_name = c.col)
  UNION ALL
  SELECT 20 + f.n, f.area, f.sig,
         CASE WHEN f.visitors THEN 'exists; visitors (anon) may call it' ELSE 'exists' END,
         CASE WHEN to_regprocedure(f.sig) IS NULL THEN 'MISSING'
              WHEN f.visitors AND NOT has_function_privilege('anon', to_regprocedure(f.sig), 'EXECUTE')
                THEN 'exists; visitors may NOT call it'
              WHEN f.visitors THEN 'exists; visitors (anon) may call it'
              ELSE 'exists' END,
         to_regprocedure(f.sig) IS NOT NULL
           AND (NOT f.visitors OR has_function_privilege('anon', to_regprocedure(f.sig), 'EXECUTE'))
  FROM fns f
  UNION ALL
  SELECT 40 + p.n, 'Season closure (B1)', 'Migration anchor in ' || p.fn, 'anchor found (or already patched)',
         CASE WHEN x.d IS NULL THEN 'function MISSING'
              WHEN position(p.marker IN x.d) > 0 THEN 'already patched'
              WHEN position(p.anchor IN x.d) > 0 THEN 'anchor found'
              ELSE 'CHANGED: the migration would stop here; it must be updated first' END,
         x.d IS NOT NULL AND (position(p.marker IN x.d) > 0 OR position(p.anchor IN x.d) > 0)
  FROM patch p CROSS JOIN LATERAL (SELECT pg_get_functiondef(to_regprocedure(p.sig)) AS d) x
  UNION ALL
  SELECT 50, 'Season closure (B1)', 'Season-closure migration applied?', 'not yet (until #107 is approved), or fully',
         CASE WHEN has_cols AND has_status THEN 'applied'
              WHEN NOT has_cols AND NOT has_status THEN 'not applied (the sites treat this as open)'
              ELSE 'PARTLY: compare with the migration before going on' END,
         has_cols = has_status
  FROM b1
  UNION ALL
  SELECT 51, 'Season closure (B1)', 'Pre-apply: every city with a site has launched (registrations_open)',
         'all true',
         coalesce('NOT OPEN: ' || string_agg(site || ' (' || coalesce(country || '/' || city, 'no city') || ')', ', ')
                    FILTER (WHERE registrations_open IS NOT TRUE OR is_active IS NOT TRUE), 'all true'),
         count(*) FILTER (WHERE registrations_open IS NOT TRUE OR is_active IS NOT TRUE) = 0
  FROM site_cities
  UNION ALL
  SELECT 60, 'Site CMS (C2, D2)', 'vfi and Riga site addresses (the Site CMS reads /cms/builtin there)',
         'riga https://riga.iniac.se, vfi https://vfi.iniac.se',
         coalesce(string_agg(site || ' ' || url, ', ' ORDER BY site) FILTER (WHERE site IN ('vfi', 'riga')), 'MISSING'),
         count(*) FILTER (WHERE (site, url) IN (('vfi', 'https://vfi.iniac.se'), ('riga', 'https://riga.iniac.se'))) = 2
  FROM site_cities
  UNION ALL
  SELECT 61, 'Site CMS (C2, D2)', 'Saved content for vfi and Riga', 'both saved, with a sections list',
         coalesce(string_agg(site || ' v' || version, ', ' ORDER BY site), 'MISSING'),
         count(*) FILTER (WHERE json_typeof(content -> 'sections') = 'array') = 2
  FROM public.fut_inno_site_content WHERE site IN ('vfi', 'riga')
  UNION ALL
  SELECT 62, 'Site CMS (C2, D2)', 'Editors can read earlier versions (to put one section back)', 'a SELECT policy',
         coalesce(string_agg(policyname, ', '), 'MISSING'), count(*) > 0
  FROM pg_policies WHERE schemaname = 'public' AND tablename = 'fut_inno_site_versions' AND cmd IN ('SELECT', 'ALL')
  UNION ALL
  SELECT 70, 'Privacy', 'What the public idea list returns', 'reviewed public text, image and school only',
         coalesce(pg_get_function_result(to_regprocedure('public.fut_inno_public_ideas()')), 'MISSING'),
         coalesce(pg_get_function_result(to_regprocedure('public.fut_inno_public_ideas()'))
                    !~* '(email|phone|guardian|birth|pupil|student|first_name|last_name|full_name)', false)
)
SELECT area, check_name, expected, found, ok FROM checks ORDER BY n;
```

**Expected:** 20 rows, and **every `ok` is `true`**. In particular:

| `check_name` | `found` should be |
|---|---|
| Migration anchor in submit_fut_inno_registration, submit_kid_idea, vote_for_idea | `anchor found` (3 rows) |
| Season-closure migration applied? | `not applied (the sites treat this as open)` |
| Pre-apply: every city with a site has launched | `all true` |
| vfi and Riga site addresses | `riga https://riga.iniac.se, vfi https://vfi.iniac.se` |
| Saved content for vfi and Riga | `riga v10, vfi v45` (a higher number means an editor saved since 26 December: tell us, and we rerun the content export) |

Any `ok = false`: stop, and send us the row. Nothing gets merged until it's explained.

### Q2. Registration settings per city

```sql
-- ── Q2. Registration settings per city ───────────────────────────────────────────────────────────────────────────
-- registrations_open means "this city has launched". The season-closure columns show as null until B1 is applied.
SELECT co.slug AS country, ci.slug AS city, ci.code, ci.is_active, ci.registrations_open,
       to_jsonb(ci) -> 'idea_voting_open' AS idea_voting_open,
       to_jsonb(ci) -> 'registration_closed_forms' AS registration_closed_forms,
       ci.program_slugs,
       (SELECT string_agg(s.site, ', ' ORDER BY s.site) FROM public.fut_inno_sites s WHERE s.city_id = ci.id) AS sites
FROM public.fut_inno_cities ci
JOIN public.fut_inno_countries co ON co.id = ci.country_id
ORDER BY 1, 2;
```

**Expected:** one row per city. For latvia/riga, sweden/eskilstuna, sweden/vasteras and sweden/vaxjo, `is_active` and `registrations_open` are `true`. `idea_voting_open` and `registration_closed_forms` are empty (`NULL`): those columns only exist after #107's migration.

### Q3. Kid and Young InnoHack switches

```sql
-- ── Q3. Kid and Young InnoHack switches (one row) ──────────────────────────────────────────────────────────────────
SELECT kid_registration_open, kid_ideas_close_at, young_registration_open, young_registration_close_at,
       guardian_confirm_close_at, young_guardian_close_at, privacy_version, updated_at
FROM public.fut_inno_innohack_settings;
```

**Expected:** one row. There's no right or wrong value. We record `kid_registration_open` and `young_registration_open` now, because the season SQL switches them off and its undo needs to know what they were.

### Q4. Saved Site CMS content per site

```sql
-- ── Q4. Saved Site CMS content: every site, its sections and its last save ─────────────────────────────────────────
-- vfi and Riga get the D2 update. IBK, esk and vxo must stay as they are: note their versions to compare afterwards.
SELECT c.site, c.version, c.updated_at,
       json_array_length(c.content -> 'sections') AS sections,
       (SELECT string_agg((x ->> 'id') || CASE WHEN (x ->> 'visible')::boolean IS FALSE THEN ' (hidden)' ELSE '' END, ', ')
          FROM json_array_elements(c.content -> 'sections') x) AS section_ids,
       (SELECT v.version || ' · ' || v.saved_at::date || ' · ' || coalesce(v.summary, '')
          FROM public.fut_inno_site_versions v WHERE v.site = c.site ORDER BY v.version DESC LIMIT 1) AS last_saved_version
FROM public.fut_inno_site_content c
ORDER BY c.site;
```

**Expected:** five rows, with these versions:

| site | version |
|---|---|
| esk | 10 |
| ibk | 36 |
| riga | 10 |
| vfi | 45 |
| vxo | 3 |

A higher version means an editor saved since 26 December. That's fine, but tell us: the vfi and Riga update is then re-checked against the new content before anyone saves (GO-LIVE-CHECKLIST A7).

### Q5. Migrations on main that production has not recorded

```sql
-- ── Q5. Migrations on main (b4c1f75e) that production has not recorded ─────────────────────────────────────────────
-- No rows = production has every migration on main. Supabase CLI records each pushed migration here.
WITH main(version) AS (VALUES
  ('20260117185806'), ('20260117185817'), ('20260117190448'), ('20260118101652'), ('20260210150436'), ('20260210150447'),
  ('20260428001436'), ('20260513090000'), ('20260513093000'), ('20260614120000'), ('20260616090000'), ('20260616120000'),
  ('20260616130000'), ('20260616140000'), ('20260616150000'), ('20260616160000'), ('20260616170000'), ('20260616190000'),
  ('20260616200000'), ('20260617100000'), ('20260621100000'), ('20260625100000'), ('20260713100000'), ('20260826100000'),
  ('20260827100000'), ('20260827110000'), ('20260827120000'), ('20260827130000'), ('20260827140000'), ('20260827150000'),
  ('20260827160000'), ('20260827170000'), ('20260827180000'), ('20260827190000'), ('20260827200000'), ('20260827210000'),
  ('20260827220000'), ('20260827230000'), ('20260827240000'), ('20260827250000'), ('20260828100000'), ('20260828110000'),
  ('20260828120000'), ('20260828130000'), ('20260902100000'), ('20260903100000'), ('20260903110000'), ('20260903120000'),
  ('20260903130000'), ('20260905100000'), ('20260907070000'), ('20260909080000'), ('20260910062441'), ('20260910090000'),
  ('20260913060000'), ('20260913120000'), ('20260913150000'), ('20260917100000'), ('20260917110000'), ('20260920120000'),
  ('20260920140000'), ('20260920140100'), ('20260921103000'), ('20260926072949'), ('20260926072950'), ('20260926073541'),
  ('20260926120000'), ('20260926130000'), ('20260926191127'), ('20260929153000'), ('20260929153500'), ('20260929153512'),
  ('20260929153513'), ('20260929153514'), ('20260929153548'), ('20260929153549'), ('20260929163000'), ('20261001111343'),
  ('20261001120000'), ('20261002110724'), ('20261002110725'), ('20261003120000'), ('20261003120100'), ('20261008100000'),
  ('20261008100100'), ('20261008100200'), ('20261009100000'), ('20261012120000'), ('20261012120100'), ('20261013100000'),
  ('20261013120000'), ('20261013140000'), ('20261013160000'), ('20261013180000'), ('20261013200000'), ('20261013220000'),
  ('20261014100000'), ('20261014110000'), ('20261014120000'), ('20261014130000'), ('20261014140000'), ('20261015120000'),
  ('20261015121000'), ('20261015122000'), ('20261015123000'), ('20261017120000'), ('20261020120000'), ('20261020140000'),
  ('20261020160000'), ('20261020165000'), ('20261020170000'), ('20261020180000'), ('20261020190000'), ('20261020200000'),
  ('20261021090000'), ('20261021120000'), ('20261021150000'), ('20261021180000'), ('20261021200000'), ('20261022120000'),
  ('20261022120100'), ('20261022160000'), ('20261026120000'), ('20261026120100'), ('20261027120000'), ('20261027150000'),
  ('20261029120000'), ('20261029160000'), ('20261030090000'), ('20261031090000'), ('20261031120000'), ('20261101120000'),
  ('20261101130000'), ('20261116100000'), ('20261116120000'), ('20261117120000'), ('20261117150000'), ('20261117190000'),
  ('20261117220000'), ('20261117230000'), ('20261117235000'), ('20261118100000'), ('20261118110000'), ('20261125120000'),
  ('20261126120000'), ('20261126130000'), ('20261128120000'), ('20261129120000'), ('20261129130000'), ('20261129140000'),
  ('20261129150000'), ('20261201090000'), ('20261201090100')
)
SELECT m.version AS on_main_not_in_production
FROM main m
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations s WHERE s.version = m.version)
ORDER BY 1;
```

**Expected:** **no rows** ("Success. No rows returned"). That means production has every migration that is on `main`. Any row is a migration on `main` that production doesn't have: send us the list before anything is merged.

### Q6. Migrations production has recorded that are not on main

```sql
-- ── Q6. Migrations production has recorded that are not on main ────────────────────────────────────────────────────
-- No rows = nothing was pushed from another branch. Rows here (for example from an open PR) are compared with the
-- release before anything is merged.
SELECT s.version, s.name
FROM supabase_migrations.schema_migrations s
WHERE s.version NOT IN (VALUES
  ('20260117185806'), ('20260117185817'), ('20260117190448'), ('20260118101652'), ('20260210150436'), ('20260210150447'),
  ('20260428001436'), ('20260513090000'), ('20260513093000'), ('20260614120000'), ('20260616090000'), ('20260616120000'),
  ('20260616130000'), ('20260616140000'), ('20260616150000'), ('20260616160000'), ('20260616170000'), ('20260616190000'),
  ('20260616200000'), ('20260617100000'), ('20260621100000'), ('20260625100000'), ('20260713100000'), ('20260826100000'),
  ('20260827100000'), ('20260827110000'), ('20260827120000'), ('20260827130000'), ('20260827140000'), ('20260827150000'),
  ('20260827160000'), ('20260827170000'), ('20260827180000'), ('20260827190000'), ('20260827200000'), ('20260827210000'),
  ('20260827220000'), ('20260827230000'), ('20260827240000'), ('20260827250000'), ('20260828100000'), ('20260828110000'),
  ('20260828120000'), ('20260828130000'), ('20260902100000'), ('20260903100000'), ('20260903110000'), ('20260903120000'),
  ('20260903130000'), ('20260905100000'), ('20260907070000'), ('20260909080000'), ('20260910062441'), ('20260910090000'),
  ('20260913060000'), ('20260913120000'), ('20260913150000'), ('20260917100000'), ('20260917110000'), ('20260920120000'),
  ('20260920140000'), ('20260920140100'), ('20260921103000'), ('20260926072949'), ('20260926072950'), ('20260926073541'),
  ('20260926120000'), ('20260926130000'), ('20260926191127'), ('20260929153000'), ('20260929153500'), ('20260929153512'),
  ('20260929153513'), ('20260929153514'), ('20260929153548'), ('20260929153549'), ('20260929163000'), ('20261001111343'),
  ('20261001120000'), ('20261002110724'), ('20261002110725'), ('20261003120000'), ('20261003120100'), ('20261008100000'),
  ('20261008100100'), ('20261008100200'), ('20261009100000'), ('20261012120000'), ('20261012120100'), ('20261013100000'),
  ('20261013120000'), ('20261013140000'), ('20261013160000'), ('20261013180000'), ('20261013200000'), ('20261013220000'),
  ('20261014100000'), ('20261014110000'), ('20261014120000'), ('20261014130000'), ('20261014140000'), ('20261015120000'),
  ('20261015121000'), ('20261015122000'), ('20261015123000'), ('20261017120000'), ('20261020120000'), ('20261020140000'),
  ('20261020160000'), ('20261020165000'), ('20261020170000'), ('20261020180000'), ('20261020190000'), ('20261020200000'),
  ('20261021090000'), ('20261021120000'), ('20261021150000'), ('20261021180000'), ('20261021200000'), ('20261022120000'),
  ('20261022120100'), ('20261022160000'), ('20261026120000'), ('20261026120100'), ('20261027120000'), ('20261027150000'),
  ('20261029120000'), ('20261029160000'), ('20261030090000'), ('20261031090000'), ('20261031120000'), ('20261101120000'),
  ('20261101130000'), ('20261116100000'), ('20261116120000'), ('20261117120000'), ('20261117150000'), ('20261117190000'),
  ('20261117220000'), ('20261117230000'), ('20261117235000'), ('20261118100000'), ('20261118110000'), ('20261125120000'),
  ('20261126120000'), ('20261126130000'), ('20261128120000'), ('20261129120000'), ('20261129130000'), ('20261129140000'),
  ('20261129150000'), ('20261201090000'), ('20261201090100')
)
ORDER BY 1;
```

**Expected:** **no rows**. Any row is a migration that production has but `main` doesn't (for example, one applied from a branch). Send us the list before anything is merged.

---

## 2. GitHub integration: does merging #107 apply its migration automatically?

**Why we ask:** the project is connected to GitHub. Every push to `main` in `abilita-edu-trust/iniac` since 27 October 2026 shows a passing *Supabase Preview* check, including pushes that changed no database file.
- Supabase's documentation says that with **Deploy to production** on, a merge to the production branch **applies new migrations** to production by itself.
- It also deploys only the Edge Functions declared in `supabase/config.toml`. The repository's `config.toml` declares none, so **no Edge Function is deployed by a merge**.
- Files in `supabase/manual/` (the season SQL and the rollback) are **never** run automatically.

**How to check (look only, don't change anything):**

1. Open https://supabase.com/dashboard/project/qixtptnyiojeoehtzmal/settings/integrations (or the project → **Project Settings** → **Integrations**).
2. Find **GitHub**. Note:
   - the connected repository (expected: `abilita-edu-trust/iniac`);
   - the **production branch** (expected: `main`);
   - whether **Deploy to production** is on;
   - whether automatic **branching** (preview branches) is on;
   - the Supabase directory, if shown (expected: `supabase` or `.`).
3. Take a screenshot of that panel and send it to us.

**What it means for the release:**

| Deploy to production | When you merge #107 | Owner action |
|---|---|---|
| **On** | Migration `20261221100000_fut_inno_close_completed_season` is applied within minutes. It only adds two settings with "open" defaults and one read-only function, so every form stays open. | None for the migration. We confirm with Q1 (its row *Season-closure migration applied?* then says `applied`). |
| **Off** | Nothing reaches the database. | 🔒 After approval: `supabase db push` (dry run first, see section 5). |

Please don't change this setting during the release. Changing it changes how every future merge behaves.

---

## 3. The `mcp` Edge Function (look only)

The repository contains an Edge Function called `mcp` whose committed file can't be deployed as it is. **Don't deploy, redeploy or delete it.** Any change to it needs its own approval.

1. In the left sidebar, click **Edge Functions**.
2. Is there a function named **mcp**? If yes, note its **last deployed / updated** date.
3. Open it → **Invocations** or **Logs**, last 7 days. Note whether it is being called, and roughly how often.
4. Send us a screenshot.

This decides whether anything needs to be done about the function after the launch. It doesn't hold the launch.

---

## 4. Backups (before the first merge)

1. **Dashboard → Database → Backups.** Check that there is a backup from the release day, and note what your plan offers (daily backups, point-in-time recovery).
2. **A logical dump with the Supabase CLI.** These commands only read from production:
   ```bash
   supabase link --project-ref qixtptnyiojeoehtzmal
   supabase db dump --linked -f schema.sql
   supabase db dump --linked --data-only -f data.sql
   supabase db dump --linked --role-only -f roles.sql
   ```
   **These files contain personal data** (registrations, guardian confirmations). Keep them in the owner's secure storage. Never put them in a repository, a shared drive or a chat.
3. Note the date and time of the dump.

---

## 5. Release-day steps that change production (each 🔒 needs approval)

These follow the sequence in [GO-LIVE-CHECKLIST.md](GO-LIVE-CHECKLIST.md#release-sequence). The owner's part:

| When | Step | Check |
|---|---|---|
| Right after #107 is merged | If **Deploy to production** is off: 🔒 `supabase migration list`, then `supabase db push --dry-run` (expect exactly one pending migration, `20261221100000_fut_inno_close_completed_season`), then 🔒 `supabase db push`. If it is on: nothing; wait for the *Supabase* check on the merge commit. | Q1 again: *Season-closure migration applied?* says `applied`, and every `ok` is `true`. Q2: `idea_voting_open` is `true` and `registration_closed_forms` is `{}` for every city. |
| After #37 is live | 🔒 Run the **season SQL**: the whole file `supabase/manual/fut_inno_close_2026_season.sql` from #107, the list in [SEASON-CLOSURE-LIST.md](SEASON-CLOSURE-LIST.md), in one *Run* | Its last result lists every setting before and after. **Save that result** (screenshot and CSV): the undo needs it. Only the three Swedish cities and the three switches may differ. |
| If anything goes wrong | 🔒 The undo at the end of the season SQL file, then, only if needed, `supabase/manual/fut_inno_close_completed_season_rollback.sql` | Q1, Q2 |
