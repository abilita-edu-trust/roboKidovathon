-- Read-only production checks for the vfi + Riga release (Supabase project qixtptnyiojeoehtzmal).
-- Run in Supabase → SQL Editor once the HTTP 402 restriction is lifted, one query at a time: select a query, then Run.
-- The SQL Editor shows only the last result, so each query is self-contained.
--
-- Every query is a plain SELECT. Nothing here writes, locks or changes anything, and no function that changes data is
-- called (pg_get_functiondef only reads a function's source text).
-- Tested on a local copy rebuilt from the migrations, before and after the season-closure migration:
-- production-checks/test-on-replay.result.txt.
--
-- PRs referred to: B1 abilita-edu-trust/iniac#107 (season closure), C2 abilita-edu-trust/iniac#108 (Site CMS tools),
-- D1 abilita-edu-trust/roboKidovathon#39 (vfi and Riga 2027).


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


-- ── Q3. Kid and Young InnoHack switches (one row) ──────────────────────────────────────────────────────────────────
SELECT kid_registration_open, kid_ideas_close_at, young_registration_open, young_registration_close_at,
       guardian_confirm_close_at, young_guardian_close_at, privacy_version, updated_at
FROM public.fut_inno_innohack_settings;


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
