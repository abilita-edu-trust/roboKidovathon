Title: Completed 2026 season: no expired vote, idea or registration calls to action

Draft. Do not merge until approved: merging main deploys the sites.

## What this does

Step 1 of the Future Innovators 2027+ plan. The sites stop offering what the 2026 season no longer takes. They follow the per-city settings from abilita-edu-trust/iniac branch `fut-inno/close-completed-season`, and some changes follow dates that have already passed.

**Changes driven by the city settings** (after the database migration and the season SQL):

- **Vote pop-up and floating button:** gone once no idea in the city can take votes.
- **Home and city vote sections, ideas pages:** "Ideas of Young Minds" with the final votes, and "Voting closed" instead of vote buttons. Every published idea keeps its votes and share link.
- **Register wizard:** closed pathways say "Registration closed" or "Ideas closed". Their form step shows a closed panel with "Choose another pathway", and Continue is disabled.
- **Ideas:** a city that closes ideas hides "Submit an idea" everywhere on its site. This is how Riga stays independent: the Västerås deadline no longer hides Riga's 2027 idea buttons.

**Changes driven by dates** (visible as soon as this merges):

- **Winter Splash page (IBK):** from 12 December 2026, 17:00 it says "Winter Splash 2026 has taken place", with links to IBK's activities and home. It shows no form even if the switch is still on.
- **Events page (vfi):** after 12 December 2026 it records the completed season. Every event is marked Completed and has no register button. In their place: "Book a school workshop or demo" and "See the ideas and final votes".
- **Ideas on vfi and IBK:** closed after 7 December 2026, as before. The idea pathway now says so on its card too.
- **Wizard text:** the expired "You can still register for Kid InnoHack until 3 December 2026" only shows while that registration is open.

**Built-in defaults** (what visitors see when the CMS can't be read, as during the current Supabase 402):

- Kid and Young InnoHack say "Registration has closed", and the Young InnoHack box is closed.
- Riga's programme-card REGISTER buttons go to `/riga/register`; they used to go to the Västerås form.

`src/lib/cityStatus.ts` reads `fut_inno_city_status`, once per city per page. A status that is missing, fails or looks unexpected counts as open; the database still decides.

## Who it affects

| Site | Effect |
|---|---|
| vfi and IBK | Västerås settings. IBK files its forms under Västerås. |
| Eskilstuna | Competition, Build & Play, ideas and vote close after the season SQL. |
| Växjö | RoboHack, ideas and vote close after the season SQL. |
| Riga | Unchanged; its 2027 season stays open. |

## Not in this PR

- **CMS text** (hero buttons, "Find your path" buttons, posters, the IBK Winter Splash promotion, header register labels). See `docs/platform-2027/step-1/content-audit-and-cms-changes.md`.
- **Generic "Register school, association or team" buttons** on five vfi pages, left for the redesign step. The register page they open now marks closed pathways.

## Checks

- vitest: 154/154 (20 files), `tsc`, `vite build`.
- Chrome against a stubbed database, with the city closed and before the migration:
  - Winter Splash shows "has taken place" even with its switch on.
  - The Events page shows "2026 season completed", "Completed" badges and the workshop booking button.
  - Riga's ideas page keeps "Submit an idea"; vfi's doesn't.
  - The vfi idea pathway shows "Ideas closed".
  - Closed: the hackathon pathway shows "Registration closed", there's no vote pop-up, and the vote call is never sent.
  - Before the migration: vote and forms work as today.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
