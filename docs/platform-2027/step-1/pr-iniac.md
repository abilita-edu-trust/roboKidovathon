Title: Fut Inno: close a completed season's forms, ideas and vote in the database (no data changes)

Opened as draft PR #107 on abilita-edu-trust/iniac on 23 December 2026 (head fut-inno/close-completed-season, 12b585d7). Text as posted:

Draft. Do not merge, apply or run anything until approved.

## What this does

Step 1 of the Future Innovators 2027+ plan. Once the 2026 season is closed, the database refuses the registrations, ideas and votes it no longer takes. No records change.

- `fut_inno_cities` gets two settings:
  - `idea_voting_open`, default `true`;
  - `registration_closed_forms`, default empty, limited to known form types plus `idea`.
- `submit_fut_inno_registration` checks `registrations_open` again, as its first version did. It also refuses a closed form with "This registration has closed".
- `submit_kid_idea` refuses a new public idea once the city lists `idea`. Until now, only the websites stopped ideas after 7 December; the database still accepted them.
- `vote_for_idea` refuses a vote once the idea's city has closed voting.
- `fut_inno_public_ideas` also returns `voting_open`.
- New `fut_inno_city_status(country, city)` for the sites. It returns only the three switches.
- Every new refusal carries `HINT 'closed'`, which the sites already read as "closed".
- The three function changes patch the live definitions at a fixed anchor, the same way as 20261021120000. If an anchor is missing, the migration stops.

## Nothing changes until someone runs the season SQL

The migration on its own keeps everything open. The closing is `supabase/manual/fut_inno_close_2026_season.sql`, run by hand after the organisers agree the list. It closes:

| | Västerås (vfi, IBK) | Eskilstuna | Växjö |
|---|---|---|---|
| Public vote | closed | closed | closed |
| RoboKidovation competition, Build & Play | closed | closed | closed (no event planned) |
| Squads (`hackathon`) | closed | — | closed (RoboHack was 21–22 November) |
| Winter Splash | closed, including the test address | — | — |
| New public ideas | closed | closed | closed |

It also switches off Kid InnoHack, Young InnoHack and Winter Splash. Since 28 November those switches are the only thing that closes Kid and Young InnoHack.

Workshops, demos, school enquiries, community, associations, volunteers and partners stay open everywhere, and Riga is untouched. The script ends with a before-and-after table of every setting; keep it, because the undo uses it.

## Rollback

`supabase/manual/fut_inno_close_completed_season_rollback.sql` removes exactly what the migration added and restores the four functions as they were. If a function has been changed since, it stops rather than guessing.

## Before applying

1. **The Supabase project must be out of its 402 restriction.** Since 21 December 2026 the API answers `402 exceed_cached_egress_quota`; checked again on 23 December 2026: the database API and sign-in still answer 402, file storage answers 200. This also stops the live sites from loading ideas and CMS content and from taking registrations.
2. Every city whose site takes registrations needs `registrations_open = true`:
   `SELECT co.slug, ci.slug, ci.is_active, ci.registrations_open FROM public.fut_inno_cities ci JOIN public.fut_inno_countries co ON co.id = ci.country_id ORDER BY 1, 2;`
3. Apply the migration (`supabase db push`), then run the season SQL, then make the CMS changes in the content checklist (Site CMS only; no content migration).

## Tested on a non-production database

The full migration history (153 earlier migrations) was replayed into PGlite, Postgres compiled to WebAssembly, with stand-ins for Supabase's auth, storage, vault and cron. Two columns that production created outside migrations (`registrations.date_range_*` as `date`, and `registrations.notes`) were added to match. All **55 checks pass**:

- The migration applies, and applying it twice changes nothing. On its own it closes nothing.
- After the season SQL, calling the functions directly as a visitor:
  - refused: competition, Build & Play and squads in Västerås, Eskilstuna and Växjö; IBK (no city, filed under Västerås); new ideas; votes on Västerås ideas; Kid and Young InnoHack; Winter Splash, public and test address;
  - accepted: workshops, demos, community and associations, and everything in Riga.
- The season SQL and the rollback change no registration, idea or vote. Final vote counts stay on the public cards.
- The rollback restores all four definitions and their permissions exactly, and the migration applies again afterwards.

Not tested on the real database: production may differ from the replayed history. The anchors make the migration stop rather than apply something wrong.

Also run locally on this branch (23 December 2026), as CI does: `npm run lint` (0 errors), `npm run test` (555 passed, 14 skipped), `npm run build`, and `scripts/check-migrations.mjs` (passed; the new `fut_inno_city_status` is callable by visitors on purpose and returns only the three switches).

On GitHub: lint-and-build, rls-tests, the secret scan and the migration security check pass. The dependency audit fails, as it has on main since 7 December 2026 (`npm audit` reports a critical advisory in `cross-spawn`, among others); it is unrelated to this SQL-only change.

## Related

- Companion change: abilita-edu-trust/roboKidovathon, branch `close-completed-season` (its PR is not opened yet). The two can merge in either order; until the status function exists, the sites treat everything as open.
- Content and CMS changes to make alongside this: a site-by-site Site CMS checklist kept with the plan (outside this repository).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
