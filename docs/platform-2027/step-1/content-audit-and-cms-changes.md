# 2026 season closure: content update checklist

Prepared 21 December 2026 for the step 1 pull requests. Nothing here has been applied.

## How to use this checklist

- **Every change in section 2 is made in Admin Panel → Site CMS.** No SQL migration is needed or planned for website content. Section 5 lists the content the CMS can't reach; that needs a code change.
- **Existing content** is the sites' built-in content on `main`. The live CMS couldn't be read because of the Supabase 402 (see [supabase-402-recovery.md](supabase-402-recovery.md)), so the saved value may differ. Check the field in Site CMS before changing it.
- The CMS can't save while the 402 lasts. Make the changes after service returns and after the season SQL has run.
- Sections are named as they appear in Site CMS, for example *Hero (top banner)*.
- **Media rules:**
  - Photos: JPEG or WebP, longest side at most 1920 px, under 500 KB each.
  - Videos: never upload them. Paste a YouTube or Vimeo link (unlisted is fine). This keeps Storage egress down (see the recovery note).
  - Use only photos and videos the organisers have approved for public use, with consent for every child shown.

## 1. The rule for completed events

| Action | Use it for | Link to | Available now? |
|---|---|---|---|
| **Explore upcoming events** | The event's main button | vfi: `/events`; IBK: `/ibk/about`; Eskilstuna: `/esk/register?tab=workshop`; Växjö: `/vxo/ideas` | Yes |
| **View results** | Finals | Public vote: the ideas page (`/ideas`, `/ibk/ideas`, `/esk/ideas`, `/vxo/ideas`). Future InnoHack winners: the home page's `#winners` section, shown **only once an organiser publishes the winners**. RoboKidovation results: a new *Text & media* block or CMS page, once the results are confirmed. | Vote: yes. Winners and RoboKidovation: after publishing |
| **View highlights** | Events with approved photos or video | A new *Text & media* block (title, text, one photo, one video link, one button) on the home page, or a new CMS page such as `/vfi/highlights-2026` | After you supply the approved media |

To hide a button, clear its text: a button with no text isn't shown.

## 2. CMS checklist, site by site

### vfi.iniac.se (site `vfi`)

| ☐ | Site CMS section | Field | Existing content | Replace with | Media needed |
|---|---|---|---|---|---|
| ☐ | Header (menu) | Register button (long / short) | REGISTER SCHOOL, ASSOCIATION OR TEAM / REGISTER | BOOK A WORKSHOP OR DEMO / BOOK | — |
| ☐ | Header (menu) | Season line | Västerås, Sweden · Autumn 2026 Season | Västerås, Sweden · 2026 season completed | — |
| ☐ | Hero (top banner) | Badge | VÄSTERÅS, SWEDEN · DECEMBER 2026 | VÄSTERÅS, SWEDEN · 2026 SEASON COMPLETED | — |
| ☐ | Hero (top banner) | Background image | current hero image | keep, or an approved photo from the 2026 finals | Optional: 1 landscape photo, 1920 × 1080 |
| ☐ | Hero (top banner) | Event card "RoboKidovation, 5 December" | → `/register?tab=competition` | → `/events`; kind "Completed" | — |
| ☐ | Hero (top banner) | Event card "Future InnoHack, 5–12 December" | → `/register?tab=hackathon` | → `/ideas`, or `#winners` once winners are published; kind "Completed" | — |
| ☐ | Hero (top banner) | Primary button | Explore Events & Register → `/events` | Explore upcoming events → `/events` | — |
| ☐ | Hero (top banner) | Secondary button | EXPLORE EVENTS → `/events` | SEE THE IDEAS AND FINAL VOTES → `/ideas` | — |
| ☐ | Journey guide → RoboKidovation | Students: button | Register a student team → competition | Explore upcoming events → `/events` | — |
| ☐ | Journey guide → RoboKidovation | Parents: button | Register your child → competition | Explore upcoming events → `/events` | — |
| ☐ | Journey guide → RoboKidovation | Teachers: button | Book a school workshop | keep (workshops stay open) | — |
| ☐ | Journey guide → Kid InnoHack | Registration open / closed message | off / "Registration opens soon" | off / "Registration has closed" | — |
| ☐ | Journey guide → Kid InnoHack | Second button | Submit an idea → `kid-submit-idea` | See the ideas → `/ideas`, or clear it | — |
| ☐ | Journey guide → Kid InnoHack | Fact "Register by 3 December 2026" | as is | "Registration closed", or remove the row | — |
| ☐ | Journey guide → Young InnoHack | Registration open / closed message | **on** / "Registration opens soon" | **off** / "Registration has closed" | — |
| ☐ | Journey guide → Young InnoHack | Professionals: second button | Become a Mentor → `mentor` | clear it | — |
| ☐ | Programmes, venues and registration | Card 1 (RoboKidovation): REGISTER | → competition | EXPLORE UPCOMING EVENTS → `/events` | — |
| ☐ | Programmes, venues and registration | Card 2 (Future InnoHack): REGISTER | → hackathon | SEE THE IDEAS → `/ideas` (VIEW RESULTS → `#winners` once published) | — |
| ☐ | Teams and final day | Build & Play poster button | Register for Build & Play (free) | clear it, or Explore upcoming events → `/events` | — |
| ☐ | Teams and final day | Junior and Senior poster buttons | Register a team → competition | clear them, or Explore upcoming events → `/events` | — |
| ☐ | Hackathon winners | Headings | built-in | keep; the section appears once winners are published in Admin → Hackathon results | Confirmed results |
| ☐ | *new* Text & media | Title / text / photo / video / button | — | "Highlights from the 2026 season", a short confirmed summary, VIEW HIGHLIGHTS → the highlights page | 1 photo; 1 video link; optionally a CMS page with more |
| ☐ | Vote | — | — | nothing: the closed title, intro and "Voting closed" are built in | — |

The dates in the journey guide, the programme cards and Teams (5 December at MISV, 12 December at Mälardalen University) describe what happened and can stay. Changing them to the past tense is optional.

### indiskbarnklubb.se (site `ibk`)

IBK has no `/events` page. "Explore upcoming events" goes to `/ibk/about`.

| ☐ | Site CMS section | Field | Existing content | Replace with | Media needed |
|---|---|---|---|---|---|
| ☐ | Header (menu) | Register button (long / short) | REGISTER SCHOOL, ASSOCIATION OR TEAM / REGISTER | BOOK A WORKSHOP OR DEMO / BOOK | — |
| ☐ | Header (menu) | Season line | Västerås, Sweden · Autumn 2026 Season | Västerås, Sweden · 2026 season completed | — |
| ☐ | Header (menu) | Menu link "Register" | → `/ibk/register` | "Book a workshop" → `/ibk/register?tab=workshop`, or remove the link | — |
| ☐ | Hero (top banner) | Promotion (Winter Splash) | "Winter Splash 2026 – Celebrate With Us!", 12 December 2026, Register Now → `/ibk/winter-splash` | turn it off; or "Thank you for celebrating Winter Splash 2026 with us", Explore IBK's activities → `/ibk/about` | Optional: 1 approved Winter Splash photo |
| ☐ | Hero (top banner) | Event cards (RoboKidovation, Future InnoHack) | → `/ibk/register?tab=competition` / `hackathon` | → `/ibk/about` and `/ibk/ideas`; kind "Completed" | — |
| ☐ | Hero (top banner) | Primary / secondary button | Explore Events & Register → `#choose-experience` | Explore IBK's activities → `/ibk/about` / SEE THE IDEAS → `/ibk/ideas` | — |
| ☐ | Journey guide → RoboKidovation | Students and Parents buttons | → `/ibk/register?tab=competition` | Explore IBK's activities → `/ibk/about` | — |
| ☐ | Journey guide → Kid InnoHack | Switch / closed message / second button | off / "opens soon" / Submit an idea | off / "Registration has closed" / See the ideas → `/ibk/ideas` | — |
| ☐ | Journey guide → Young InnoHack | Switch / closed message / Mentor button | **on** / "opens soon" / Become a Mentor | **off** / "Registration has closed" / clear | — |
| ☐ | Journey guide (simple) | Students and Parents: second button | Submit an idea → `submit-idea` | clear it | — |
| ☐ | Programmes, venues and registration | Card REGISTER buttons | → competition / hackathon | EXPLORE IBK'S ACTIVITIES → `/ibk/about` / SEE THE IDEAS → `/ibk/ideas` | — |
| ☐ | Teams and final day | Poster buttons (Build & Play, Junior, Senior) | Register … | clear them | — |
| ☐ | *new* Text & media | Community highlights | — | Only with approved IBK media and text | 1 photo; 1 video link |

### esk.iniac.se (site `esk`)

| ☐ | Site CMS section | Field | Existing content | Replace with | Media needed |
|---|---|---|---|---|---|
| ☐ | Header (menu) | Register button (long / short) | REGISTER SCHOOL, ASSOCIATION OR TEAM / REGISTER | BOOK A WORKSHOP OR DEMO / BOOK | — |
| ☐ | Header (menu) | Season line | Eskilstuna, Sweden · 2026 Season | Eskilstuna, Sweden · 2026 season completed | — |
| ☐ | Hero (top banner) | Primary button | REGISTER SCHOOL, ASSOCIATION OR TEAM → `/esk/register` | BOOK A WORKSHOP OR DEMO → `/esk/register?tab=workshop` | — |
| ☐ | Hero (top banner) | Fact "REG OPENS · 12 OCTOBER 2026" | as is | "2026 SEASON · COMPLETED" | — |
| ☐ | Hero (top banner) | Facts "NEXT STAGE · MAY 2027" and "FLIGHT TICKETS · TOP 1–2 TEAMS*" | as is | **Organisers to confirm.** Remove both if not confirmed. | — |
| ☐ | Journey guide | Students: button / second button | Register a Student or Team / Submit Your Innovation Idea | Book a workshop → `workshop` / clear | — |
| ☐ | Journey guide | Parents: button / second button | Register Your Child / Team / Submit an Idea | Book a workshop → `workshop` / clear | — |
| ☐ | Journey guide | Schools: buttons | Book School Demo or Workshop / Register Association / Class | keep (both stay open) | — |
| ☐ | Journey guide | Key date "Registration opens 12 October 2026" | as is | remove, or "Season: Completed" | — |
| ☐ | City banner and programme | Step "Registration opens 12 October 2026" | as is | optional: remove | — |
| ☐ | Event details | "International Stage: May 2027 — possibility of flight tickets…" | as is | **Organisers to confirm.** Remove if not confirmed. | — |
| ☐ | Footer | Register button | REGISTER SCHOOL, ASSOCIATION OR TEAM | BOOK A WORKSHOP OR DEMO | — |

### vxo.iniac.se (site `vxo`)

RoboHack Växjö took place on 21–22 November 2026 at Linnaeus University. **Organisers to confirm that nothing else is planned for Växjö** before these changes are made and before the season SQL closes its forms.

| ☐ | Site CMS section | Field | Existing content | Replace with | Media needed |
|---|---|---|---|---|---|
| ☐ | Header (menu) | Register button (long / short) | JOIN ROBOHACK / REGISTER | SEE THE IDEAS / IDEAS → `/vxo/ideas` | — |
| ☐ | Header (menu) | Season line | Växjö, Sweden · 21–22 November 2026 | Växjö, Sweden · RoboHack 2026 completed | — |
| ☐ | Hero (top banner) | Primary button | BRING YOUR IDEA → `submit-idea` | SEE THE IDEAS → `/vxo/ideas` | — |
| ☐ | Hero (top banner) | Secondary button | JOIN ROBOHACK → `hackathon` | BECOME A PARTNER → `/vxo/register?tab=partner` (stays open), or clear it | — |
| ☐ | Bring the problem | Button | Bring Your Idea → `submit-idea` | See the ideas → `/vxo/ideas` | — |
| ☐ | The event | Register button | Register now → `hackathon` | clear it | — |
| ☐ | Footer | Register button | JOIN ROBOHACK → `hackathon` | SEE THE IDEAS → `/vxo/ideas` | — |
| ☐ | *new* Text & media | RoboHack 2026 highlights | — | Only with approved media | 1 photo; 1 video link |

### riga.iniac.se (site `riga`)

No season-closure changes: Riga's 2027 season is upcoming, and the season SQL doesn't touch Riga. New Riga content is handled separately, in the vfi and Riga 2027 release ([../vfi-riga/README.md](../vfi-riga/README.md)).

### iniac.se (Admin Panel → Events, not the Site CMS)

| ☐ | Where | What | Change |
|---|---|---|---|
| ☐ | Admin Panel → Events | iniac.se `/events` lists every event whose status is *published*, *registration open*, *sold out* or *event day*, **whatever its date**, with a "Going" button | For each 2026 event that has taken place: *Start event day* → *Mark completed*. It then leaves the public list. Nothing is deleted. |

## 3. Admin Panel switches (not CMS text)

| ☐ | Setting | Set to | Also done by the season SQL? |
|---|---|---|---|
| ☐ | InnoHack settings → Kid InnoHack registration | off | yes |
| ☐ | InnoHack settings → Young InnoHack registration | off | yes |
| ☐ | Winter Splash settings → registration | off | yes (it also closes the city form, so the test address is refused) |
| ☐ | Hackathon results → publish winners | publish only confirmed results; this shows the *Hackathon winners* section | no |

## 4. Already handled in code (the two pull requests)

These need no CMS work.

| Where | What visitors see after the change |
|---|---|
| Vote pop-up and floating button (all sites) | Gone once no idea in the city can take votes |
| *Vote* section and ideas pages | "Ideas of Young Minds" with final votes; "Voting closed" instead of vote buttons |
| "Submit an idea" buttons | Hidden on vfi and IBK (closed 7 December), elsewhere once the city closes ideas. Riga keeps them. |
| Register wizard | Closed pathways say "Registration closed" or "Ideas closed"; a closed form shows a closed panel with "Choose another pathway" |
| Winter Splash page (IBK) | "Winter Splash 2026 has taken place", with links to IBK's activities and home |
| Events page (vfi) | "2026 season completed", every event marked Completed, "Book a school workshop or demo", "See the ideas and final votes" |
| Kid and Young InnoHack boxes (built-in) | "Registration has closed"; the Young InnoHack box is closed |
| Programme cards (built-in, all sites) | REGISTER goes to the site's own register page (Riga and IBK went to the Västerås form) |
| The database | Refuses every closed form, idea and vote, even when called directly |

## 5. Hardcoded content the CMS can't change

These need a code change in a later pull request (the redesign). Until then they are harmless: the register page marks closed pathways and the database refuses them.

### vfi code pages (roboKidovathon)

| ☐ | Page | File and line | Existing content | Proposed |
|---|---|---|---|---|
| ☐ | `/competition` | `src/components/RefCompetitionFlow.tsx:117`, `:337`; `src/components/RefTrackComparison.tsx:46`, `:67`, `:89`; `src/pages/ChallengesPage.tsx:259`, `:399` | REGISTER SCHOOL, ASSOCIATION OR TEAM | BOOK A WORKSHOP OR DEMO → `/register?tab=workshop` |
| ☐ | `/competition`, `/events` | `src/components/ParticipationFees.tsx` (built-in fees, `feesDefaults`) | 2026 fees | Hide until 2027 fees are confirmed |
| ☐ | `/how-it-works` | `src/pages/HowItWorksPage.tsx:194`, `:352` | REGISTER SCHOOL, ASSOCIATION OR TEAM | BOOK A WORKSHOP OR DEMO |
| ☐ | `/how-it-works` | `src/pages/HowItWorksPage.tsx:51`, `:65` | "Held … on 12–25 November 2026", "compete live on 5 December 2026 … SEK 3,000 in prizes" (future tense) | Past tense, or a general description without dates until 2027 is confirmed |
| ☐ | `/for-schools` | `src/pages/ForSchoolsPage.tsx:145`, `:371`, `:383` | REGISTER SCHOOL, ASSOCIATION OR TEAM | BOOK A WORKSHOP OR DEMO |
| ☐ | `/for-schools` | `src/pages/ForSchoolsPage.tsx:25` | "qualifiers (12–25 November) feed directly into the Västerås City Final on 5 December 2026" | Past tense, or without dates |
| ☐ | `/workflow` | `src/pages/WorkflowPage.tsx:225`, `:635`; `src/components/RefKioskShowcase.tsx:389`; `src/components/RefWorkflowMindMap.tsx:400` | REGISTER SCHOOL, ASSOCIATION OR TEAM | BOOK A WORKSHOP OR DEMO |
| ☐ | `/about` | `src/pages/AboutPage.tsx:102` | REGISTER SCHOOL, ASSOCIATION OR TEAM | BOOK A WORKSHOP OR DEMO |
| ☐ | All sites, when the CMS is unreachable | `src/context/SiteContext.tsx:201`, `:287` and the `src/content/sections/*.ts` defaults | In-season built-in values | Update the built-in defaults to the values in section 2, so visitors see the same content during an outage |

Keep as they are: the dates in the registration forms (seen only while a form is open), the privacy notices (`PrivacyNoticePage.tsx`, `WinterSplashPrivacyPage.tsx`) and the guardian confirmation page. These are the record of what participants agreed to.

### iniac.se and SkillSkolan (SkillSkolan repo)

Every public page is written in code: `src/pages/Index.tsx`, `About.tsx`, `Innovation.tsx`, `Education.tsx`, `Programs.tsx`, `Contact.tsx`, `skillskolan/SkillSkolanHome.tsx`, with SkillSkolan's copy in `src/lib/skillskolanText.ts`. None of it is out of date because of the 2026 season: the only Future Innovators item is the "Fut Inno" menu link to vfi.iniac.se (`src/components/Header.tsx:30`). These pages were covered by the earlier homepage redesign drafts, which are not part of this release; they are not covered by this checklist.

## 6. Facts the organisers need to confirm

1. Eskilstuna: is the "May 2027 international stage / flight tickets for the top 1–2 teams" confirmed?
2. Växjö: is anything planned? (Needed before closing its forms and changing its site.)
3. Results: which Future InnoHack and RoboKidovation winners may be published?
4. Highlights: which 2026 photos and videos are approved, with consent for every child shown?
5. 2027: dates for Västerås, Eskilstuna and IBK, so "Explore upcoming events" can point to real events.
