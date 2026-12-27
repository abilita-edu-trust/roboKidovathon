# vfi.iniac.se and riga.iniac.se for 2027 outreach (local, for review)

Prepared 22 December 2026. **This is local only.** The code is on branch `fi-2027/vfi-riga` of roboKidovathon (now at `5d98abc`), which is built on `fi-2027/cms-builtin-sections` and the unmerged step-1 branch `close-completed-season`.

> **Status, 22 December 2026:** the direction here is accepted. Production readiness (Site CMS tools, the Site CMS update for the saved vfi and Riga content, enquiry routes, shared content, final previews, test results and the release order) is in [../production-readiness/README.md](../production-readiness/README.md). Corrections to this page are marked *Corrected*.

The following have **not** been done:
- nothing is pushed, merged or deployed;
- no SQL has been written or run;
- no production Site CMS content has been changed.

The Supabase 402 recovery and the 2026 season closure stay separate release requirements.

## 1. What changes

### VFI (vfi.iniac.se): the reference site

**Retained.** Every earlier home section stays, in its earlier order:
- partners, Meet us, Find your path (RoboKidovation, and Future InnoHack with its Kid and Young InnoHack tracks);
- programme boxes, winners, categories, teams and final day, fees, ideas and vote;
- jury, speakers, volunteer, Read the full details, and the footer.

All pages are retained too: competition, curriculum (Lgr22), workflow, about, register, ideas, events and the Winter Splash pages. English and Swedish both work.

**Added.** Three new sections sit directly after the hero:

| Section | Content |
|---|---|
| **The 2026 season** (`season-2026`) | The three completed finals, each marked *Completed*:<br>• IES Eskilstuna, 2 December 2026<br>• MISV Västerås, 5 December 2026<br>• MDU Grand Finale, 12 December 2026<br>Each links to its results (ideas and final votes, winners). Below them is a **Highlights** gallery of photos and video links, entered once in the vfi Site CMS (field `gallery`). An item shows only once its *Approved to publish* switch is on. |
| **Riga Future Innovators 2027** (`riga-2027`) | The three Riga 2027 events (see section 1.2) and the same three programmes with Riga's status. Buttons go to **Riga's** register page; "Visit Riga" goes to riga.iniac.se. |
| **Opportunities** (`opportunities`) | Four cards: schools (book a workshop or demo), universities, sponsors, and industry and mentors (partner and mentor forms). |

**Changed built-in text:**
- **Hero:** completed-season badge; the three finals plus Riga 6 February 2027 (planned) as event cards; key facts (2026 finals 2, 5 and 12 December; next Riga, planned). The prize-pool fact is removed from the hero.
- **Menu button:** "Book a workshop or demo".
- **Footer:** register text for 2027 outreach.

IBK keeps the 2026 versions of all of these: `VFI_SITE_2026` holds them unchanged, and IBK uses it.

### Riga (riga.iniac.se): same structure

**Retained:**
- Riga's register page, ideas and vote, Meet us, teams and final day, jury, speakers, volunteer and contact;
- English and Latvian;
- Riga's own city status: its forms and ideas are **not** closed by the Västerås deadlines.

**Added:**

| Section | Content |
|---|---|
| **Riga Future Innovators 2027** | Right after the hero. It holds three items:<br>• **Planned:** RoboKidovation school-level event at the International School of Riga, 6 February 2027;<br>• **Under discussion:** University Grand Finale, with no date or venue;<br>• **Open now:** school workshops and demos.<br>Every button goes to `/riga/register?tab=…`. |
| **Our Swedish journey 2026** | The same three Swedish events and the same highlights as on vfi, read from vfi's CMS (not copied). Every card carries **🇸🇪 Took place in Sweden**, and the intro says the events took place in Eskilstuna and Västerås, Sweden, with Swedish schools, venues and partners. |
| **Opportunities** | The same four cards, for Riga. The university card mentions the Grand Finale under discussion. |
| **Events page** `/riga/events` | New. The same events page as vfi. |

**Changed:**
- **Same three programmes:** Find your path now shows RoboKidovation, and Future InnoHack with Kid InnoHack and Young InnoHack. This uses a layout-only switch, `journey.innohackTracks`, so Riga is not tied to the Västerås forms, deadlines or company challenges.
- **Riga's own dates and venues** in the shared programme sections:
  - RoboKidovation: 6 February 2027, planned, ISR;
  - Kid InnoHack: dates to be announced;
  - Young InnoHack: University Grand Finale under discussion;
  - "Registration opens when the dates are announced".

  The rules are in `src/data/cities/rigaLocalise.ts`. A test fails if any Riga section outside the Swedish journey mentions MISV, Västerås, Mälardalen, MDU, Eskilstuna, ABF or an October–December 2026 date.
- **Riga's confirmed partners only** (*Corrected*): INIAC (programme and pedagogy) and SkillSkolan (education and technology partner). Blix, IBK and ABF Västerås no longer appear in Riga's partner strip or footer; Blix remains vfi's robotics-kit partner.
- **Menu:** Home · RoboKidovation · InnoHack · Events · Sweden 2026 · Contact, and the **Register your school** button.

### Both sites

| What | Detail |
|---|---|
| **Region selector** | 🇸🇪 Sweden / 🇱🇻 Riga, in the header and the mobile menu, on vfi and Riga only. Locally it links within the app; live it links to the other domain. IBK, Eskilstuna and Växjö are unchanged. |
| **Events page** (`/events`, `/riga/events`) | Filters: *All / Upcoming and open / Completed* and *All / Sweden / Riga*. Completed events show results links instead of registration buttons. Planned, under-discussion and open events keep their own registration links. vfi also keeps its Västerås 2026 programme timeline and the fees. |

## 2. One source for shared content (no duplicate CMS content)

| Content | Where it lives | Shown on |
|---|---|---|
| Event facts: date, venue, status, links | `src/content/network.ts`, one list in code | vfi and Riga: season, Riga 2027, events page |
| Approved photos and video links | vfi Site CMS → section *The 2026 season* → Highlights | vfi, and Riga (read from vfi) |
| Winners | Admin Panel → winners (existing, per city) | vfi `#winners`; Riga shows only Riga's own |
| Student innovations, ideas and votes | Existing ideas pages (`/ideas`, `/esk/ideas`, `/riga/ideas`) | Linked from the event cards |
| Registration | Each site's own register page and city status | Unchanged and independent |

## 3. Checks

| Check | Result |
|---|---|
| Type check (`tsc`) | Passed |
| Production build (`vite build`) | Passed |
| Unit tests (`vitest`) | **169 passed**, 21 files |

The unit tests include 15 new network tests:
- shared events; links between the sites; Riga registration routing;
- Latvian and Swedish coverage;
- no Västerås content on Riga;
- IBK, Eskilstuna and Växjö unchanged;
- placement under a saved CMS document.

Ten earlier tests were updated where the behaviour changed on purpose: Riga's programme boxes, and the vfi hero now being the completed-season hero.

**Interaction checks:** `preview.mjs` runs the real app against a stub database. **43 of 43 passed** ([previews/checks.json](previews/checks.json)):

| Area | Checks |
|---|---|
| Regional navigation | vfi ↔ Riga links and the current marker; mobile menu; none on IBK or Eskilstuna |
| Event filters | 6 events; 3 upcoming and open; 3 completed; 3 Sweden and 3 Riga, on both sites |
| Programme links | Section anchors exist; Kid and Young InnoHack tabs on both sites |
| Registration routing | Every Riga button goes to `/riga/register?tab=…`; none goes to the Västerås form; completed events have no registration buttons |
| Language switching | vfi EN ↔ SV; Riga EN ↔ LV; no Swedish text on Riga in Latvian; no third language offered |
| Swedish labelling | Swedish venues appear on Riga only inside the Swedish journey, and every Swedish card carries "Took place in Sweden" |
| Layout | No sideways scrolling at 1280 px or 390 px |

**Screenshots** are in [previews/](previews/) (built-in content only; the final previews with the saved Site CMS content are in [../production-readiness/previews/](../production-readiness/previews/)): current and updated; vfi home, vfi events, Riga home and Riga events; desktop and mobile. The updated screenshots show two **PLACEHOLDER** highlights. They exist only in the preview, to show that highlights entered on vfi appear on Riga. No real media has been added.

## 4. Going live later (not done: needs approval)

1. Merge and deploy step 1 (`close-completed-season`), then this branch.
2. **The new sections appear without any CMS step.** The saved Site CMS documents don't have them, so the site places each one after the section before it:
   - vfi: right after the hero;
   - Riga: Riga 2027 after the hero, and the Swedish journey and Opportunities after the programme section.

   A test checks this against a saved document.
3. **Sections already saved in the Site CMS keep their saved text.** The new built-in text shows only where nothing is saved. The exact new values are in [builtin-content/vfi.json](builtin-content/vfi.json) and [builtin-content/riga.json](builtin-content/riga.json).

   | Site | Section | What to do in the Site CMS |
   |---|---|---|
   | vfi | Header | Register button "BOOK A WORKSHOP OR DEMO" / "BOKA WORKSHOP ELLER DEMO"; short "BOOK" / "BOKA"; season line "Sweden · 2026 season completed · Riga 2027 next". |
   | vfi | Hero | Badge, intro, the 4 event cards, primary button and key facts, as in `builtin-content/vfi.json`. Overlaps with the step-1 CMS checklist; apply this version. |
   | vfi | Footer | Register text and button label. |
   | Riga | All saved sections | *Corrected:* see [../production-readiness/cms-update/](../production-readiness/cms-update/). The content rebuilt from the migrations shows Riga's saved hero, programme section and teams still name the earlier "12–13 February 2027" hackathon plan (9 places) and keep Blix in the partner strip. The "5 December 2026" and "MISV" texts reported here earlier were not in Riga's saved content: they came from the old built-in defaults filling fields the saved content lacks, and the new built-in content replaces them. |

4. Add the approved photos and video links to vfi → *2026 season in Sweden* → Highlights, and switch on *Approved to publish* for each. This needs the season section added in the Site CMS (change 5.2, now built).

## 5. Minimum changes to the INIAC Admin Panel Site CMS

*Corrected:* these are now built on SkillSkolan branch `fut-inno/site-cms-section-tools` (`7c5c9ab0`), with a before-and-after preview, part-by-part reset, explicit confirmation, Undo and "put one section back from an earlier version". See [../production-readiness/README.md](../production-readiness/README.md) §2 and the [demonstration](../production-readiness/cms-demo/). The list below is the original plan.

These go in SkillSkolan `src/lib/siteCms.ts` and the Site CMS editor. There is no new CMS and no new table.

1. **Names:** add `season-2026` → "2026 season (Sweden)", `riga-2027` → "Riga 2027" and `opportunities` → "Opportunities" to `SECTION_NAMES`.
2. **Add a built-in section that the saved document lacks.** Today the editor can add only Text & media, people and details blocks, so the three new sections show but can't be edited or hidden. The editor inserts the section with its built-in data as the starting form. The data comes from a JSON export of the site defaults: `scripts/export-site-defaults.ts` in roboKidovathon does this. Note that it currently fails because it imports a file that no longer exists; that is a one-line fix.
3. **"Reset to built-in content" for one section.** This uses the same export. It is the practical way to move Riga's Find your path, programme cards and teams to the new Riga text. Saving records a new version, and earlier versions can still be restored.
4. **Reserved page paths:** add `events` to `RESERVED_PATHS`, because `/riga/events` is now a built-in page.

## 6. Facts to confirm before going live

The current list, with the later additions, is in [../production-readiness/GO-LIVE-CHECKLIST.md](../production-readiness/GO-LIVE-CHECKLIST.md) A2.

| # | Fact | Shown as |
|---|---|---|
| 1 | RoboKidovation school-level event at the International School of Riga, 6 February 2027 | **Planned** |
| 2 | University Grand Finale in Riga. No university, date or venue is named. | **Under discussion** |
| 3 | Kid InnoHack in Riga follows the Swedish format: a kickoff, three online checkpoints, a final, and teams of four. Places, cost and dates are not stated. | "Dates to be announced" |
| 4 | Riga partners: INIAC and SkillSkolan (*Corrected*: Blix removed until confirmed for Riga). | Partner strip and footer |
| 5 | MISV 5 December 2026 included Build & Play and the Kid InnoHack kickoff, as in the published programme. | MISV card summary |
| 6 | Winners for 12 December are published in the Admin Panel. The "See the winners" link opens the winners section, which shows nothing until they are. | MDU card link |
| 7 | The Latvian texts are new and need a native speaker's review. | Riga in LV |
| 8 | The vfi site name stays "Västerås Future Innovators 2026" (header and footer). | Unchanged |

## 7. Known limits

- On both sites, the hero with event cards shows one main button. The second button (vfi "Riga 2027", Riga "Our Swedish journey") is not shown in that layout; the same destinations are in the event cards and the menu.
- The floating "Robot cursor" toggle can cover the last hero fact at some desktop widths. This is existing behaviour.
- The region selector and language pill are below the 44 px touch-target size. This matches the existing header controls and is part of the deferred platform-wide 44 px task.
- Riga's register wizard still names its hackathon "Young Inno Hack". It is Riga's existing form and was left as it is.

## 8. Files

roboKidovathon, branch `fi-2027/vfi-riga`:

| File | Status | Contents |
|---|---|---|
| `src/content/network.ts` | New | Shared events, regions and links between the sites |
| `src/content/sections/network.ts` | New | Season, Riga 2027 and Opportunities defaults (EN, SV, LV) |
| `src/components/network/` | New | `NetworkSections.tsx` (season, Riga 2027 and event cards) and `RegionSwitch.tsx` |
| `src/data/cities/rigaLocalise.ts` | New | Riga's dates and venues in the shared sections |
| `src/pages/EventsPage.tsx` | Changed | Past, current and upcoming events with filters |
| `src/content/registry.tsx` | Changed | The three section types, home order and the `localise` hook |
| `src/context/SiteContext.tsx` | Changed | `VFI_SITE` (2027 outreach) and `VFI_SITE_2026` (IBK) |
| `src/data/cities/riga.ts` | Changed | Riga config |
| `src/data/cities/ibk.ts` | Changed | Uses `VFI_SITE_2026`, so IBK is unchanged |
| `src/lib/routes.ts` | Changed | `/riga/events` |
| `src/components/city/citySites.ts` | Changed | Riga section list and events page |
| `src/App.tsx` | Changed | Events page on vfi and Riga |
| `src/components/Navbar.tsx` | Changed | Region selector |
| `src/components/AudienceJourneys.tsx` | Changed | Hides an empty session time |
| `src/content/sections/{journey,programmes,live}.ts` | Changed | Layout-only switch |
| `src/translations/{lv,sv}.ts` | Changed | New hero fact labels |
| Tests | New and changed | `src/content/network.test.ts`, plus updates in `journey.test.ts`, `cityStatus.test.ts`, `buildplay.test.ts` and `innohack.test.ts` |

This folder:

| File | Contents |
|---|---|
| `compare.html` | Side-by-side comparison page (current vs updated, checks, going live); open it from this folder |
| `preview.mjs` | Screenshots and interaction checks |
| `previews/` | Screenshots and `checks.json` |
| `builtin-content/` | New built-in content of vfi and Riga |
