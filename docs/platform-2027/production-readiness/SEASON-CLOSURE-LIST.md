# 2026 season closure: the list for final approval

This is exactly what the season SQL closes and what stays open. It needs the organisers' approval before the Supabase owner runs it (GO-LIVE-CHECKLIST A2, A4).

- **The SQL:** `supabase/manual/fut_inno_close_2026_season.sql` in [abilita-edu-trust/iniac#107](https://github.com/abilita-edu-trust/iniac/pull/107).
- **When:** only after #107's migration is applied and the websites from #37 are live. See [GO-LIVE-CHECKLIST.md](GO-LIVE-CHECKLIST.md), "Release sequence".
- **What it changes:** settings only, in one transaction. No registration, idea, vote, score, evaluation or guardian confirmation is changed or deleted. Everything already submitted stays in the Admin Panel.
- **How it closes things:** each closed form or vote is **refused by the database**, not only hidden on the websites. Once the SQL commits, the websites show it as closed.

## Which website files under which city

| City setting | Websites that file their forms there |
|---|---|
| Västerås | **vfi.iniac.se** and **indiskbarnklubb.se** (IBK registers under Västerås) |
| Eskilstuna | esk.iniac.se |
| Växjö | vxo.iniac.se |
| Riga | riga.iniac.se. **Not touched.** |

So whatever closes for Västerås also closes on indiskbarnklubb.se.

## What closes and what stays open

✖ = closes · ✔ = stays open · — = the site has no such form

| Form or vote | Västerås (vfi, IBK) | Eskilstuna | Växjö | Riga |
|---|---|---|---|---|
| RoboKidovation **competition** registration | ✖ (final 5 Dec 2026) | ✖ (final 2 Dec 2026) | ✖ (no event planned) | ✔ |
| **Build & Play** registration | ✖ (5 Dec 2026) | ✖ (2 Dec 2026) | ✖ (no event planned) | ✔ |
| **Hackathon squads** (Future InnoHack in Västerås, RoboHack in Växjö) | ✖ (12 Dec 2026) | ✔ (not in Eskilstuna's list) | ✖ (21–22 Nov 2026) | ✔ (Riga's Young InnoHack sign-ups use this form) |
| **Winter Splash** registration | ✖ (12 Dec 2026) | — | — | — |
| **New public ideas** | ✖ (closed on the sites since 7 Dec 2026) | ✖ | ✖ | ✔ |
| **Public vote** on ideas | ✖ | ✖ | ✖ | ✔ |
| **Kid InnoHack** registration | ✖ (ended 12 Dec 2026) | — | — | — (Riga doesn't use it) |
| **Young InnoHack** registration (Sweden) | ✖ (ended 12 Dec 2026) | — | — | — (Riga doesn't use it) |
| Workshop and demo **bookings** | ✔ | ✔ | ✔ | ✔ |
| School enquiries | ✔ | ✔ | ✔ | ✔ |
| **Association** sign-ups | ✔ | ✔ | ✔ | ✔ |
| **Community** sign-ups | ✔ | ✔ | ✔ | ✔ |
| **Volunteers** | ✔ | ✔ | ✔ | ✔ |
| **Partners and sponsors** | ✔ | ✔ | ✔ | ✔ |
| **Mentors** | ✔ | ✔ | ✔ | ✔ |

**Already submitted ideas and their vote counts stay visible.** Only new ideas and new votes are refused.

**Please confirm two details:**
- **Växjö:** competition and Build & Play are closed even though no Växjö event of either is planned on the site or in the database. Untick them if Växjö should keep taking them.
- **Eskilstuna:** hackathon squads are **not** closed, because Eskilstuna had no hackathon in 2026. Say if they should close too.

## The exact settings

**Per city:** `fut_inno_cities`, the two columns that #107's migration adds.

| City | `idea_voting_open` | `registration_closed_forms` |
|---|---|---|
| sweden/vasteras | false | competition, build-play, hackathon, winter-splash, idea |
| sweden/eskilstuna | false | competition, build-play, idea |
| sweden/vaxjo | false | competition, build-play, hackathon, idea |
| latvia/riga | not changed (true) | not changed (empty) |

**Two switches that apply to every site:**

| Table | Setting | Becomes | Why it can't affect Riga |
|---|---|---|---|
| `fut_inno_innohack_settings` | `kid_registration_open`, `young_registration_open` | false | The Kid and Young InnoHack sign-up functions accept only vfi and IBK. Riga's InnoHack sign-ups use its own hackathon form, under Riga. |
| `fut_inno_winter_splash_settings` | `registration_open` | false | Winter Splash was a Västerås event. This switch also closes its test address. |

## Riga stays independent

- The SQL never touches the Riga row. Riga's 2027 registrations, enquiries, ideas and vote stay open.
- #107's migration adds the two per-city columns with "open" defaults: voting open, nothing closed. So Riga behaves exactly as today.
- Riga's forms file under Riga. None of the Swedish settings above is read for Riga.
- After the SQL runs, its last result lists every setting before and after. **Only the three Swedish cities and the three switches may differ.** If the Riga row shows a change, stop and undo.

## Undo

- No data is changed, so undoing means putting the settings back.
- The SQL's last result lists each setting before and after. Save it: the undo uses it.
- The undo is at the end of the SQL file:

```sql
UPDATE public.fut_inno_cities SET idea_voting_open = true, registration_closed_forms = '{}'
 WHERE slug IN ('vasteras', 'eskilstuna', 'vaxjo');
```

Then switch back on any switch that the saved result shows as `true` before. Use the Admin Panel (InnoHack settings, Winter Splash settings), or the three `UPDATE` lines at the end of the file.

Running the undo is production SQL, so it needs approval like the SQL itself.
