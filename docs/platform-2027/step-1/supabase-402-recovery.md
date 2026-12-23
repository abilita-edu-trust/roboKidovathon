# Supabase HTTP 402: restoring service and stopping the egress overrun

Prepared 21 December 2026. Project `qixtptnyiojeoehtzmal` (shared by iniac.se, SkillSkolan, the Future Innovators city sites, IBK, skillskolan.eu and blocks.skillskolan.eu).

**Status on 21 December 2026:** the database API and sign-in answer HTTP 402 with this message: *"Service for this project is restricted due to the following violations: exceed_cached_egress_quota. The project owner must upgrade their plan or remove spend caps to restore service."* File storage still answers. The step 1 migration, the season SQL and both deployments are **on hold** until the 402 is gone.

The billing facts below are from Supabase's own pages, read on 21 December 2026 (links at the end). Supabase bills in US dollars.

## 1. What the owner must do

Only an **owner** of the Supabase organisation can do this. Sign in at supabase.com with the account that owns the organisation.

### Step 1: find the plan, the billing cycle and what is over the limit

1. Open **Organization → Billing** (`https://supabase.com/dashboard/org/_/billing`). Note:
   - the **plan** (Free or Pro);
   - whether the **spend cap** is on (Pro only);
   - the **current billing cycle** dates, shown under *Upcoming Invoice*. The day after the cycle ends is the **usage reset date**.
2. Open **Organization → Usage** (`https://supabase.com/dashboard/org/_/usage`). For each project in the organisation, check *Cached Egress*, *Egress*, *Storage size* and *Database size* against the limit. Hover over a day to see which service used the egress. Write down the busiest days. Section 2 explains what to look for.
3. Count the **active projects** in the organisation. This matters for the Pro cost (step 2).

### Step 2: choose one way to lift the restriction

| | Option A: upgrade Free → Pro | Option B: already on Pro, turn the spend cap off | Option C: wait for the reset |
|---|---|---|---|
| When the restriction lifts | Immediately ("upgrades take effect immediately") | Immediately | At the start of the next billing cycle, sometimes with a short delay, **and only if every resource in the organisation is then under its limit** |
| Cost | **$25 a month** plus tax if any. It includes $10 of compute credit, which pays for one Micro instance. **Each further active project costs about $10 a month in compute.** The spend cap does not cover compute. | Overage above the Pro quota: **$0.03 per GB** of cached egress above 250 GB, **$0.09 per GB** of other egress above 250 GB | Nothing |
| Included egress per month | 250 GB cached egress + 250 GB other egress (Free: 5 GB + 5 GB) | Same as Pro | Free: 5 GB + 5 GB |
| Risk | The spend cap is **on** by default on Pro. If the organisation exceeds a Pro quota, that item is blocked again until the next cycle. | Overage is billed, with no upper limit, until the cap is back on. Turning the cap back on within 30 days gives **no new grace period**. | Until the egress cause (section 2) is fixed, the same pages use up the 5 GB again and the sites stop working again. |
| How | Billing → *Subscription Plan* → *Change subscription plan* → Pro. A payment card is needed. The fee is charged up front and usage at the end of the cycle. Supabase doesn't say whether the first month is prorated. | Billing → *Cost Control* → turn *Spend Cap* off | Nothing; check again after the reset date |

The Supabase support team "cannot extend grace periods or make exceptions", so asking them won't lift the restriction sooner.

**Recommendation: Option A (Pro, keeping the spend cap on).**
- It restores service now, and 250 GB of cached egress is 50 times the Free quota.
- With the spend cap on, the most the organisation can be billed is $25 a month, plus about $10 for each active project beyond the first.
- Fix the egress cause anyway (section 3). Otherwise the sites will keep using far more transfer than they need.

If the organisation must stay on Free, use Option C only after the fixes in section 3 are deployed. The fixes need the deploy that is on hold, so on Free the sites stay restricted until at least the reset date.

### Step 3: check that service is back

Run this in a terminal. It needs the anon key, which is public (it is in every site's JavaScript):

```sh
curl -s -o /dev/null -w "%{http_code}\n" \
  "https://qixtptnyiojeoehtzmal.supabase.co/rest/v1/fut_inno_cities?select=code&limit=1" \
  -H "apikey: <anon key>"
```

`200` means service is back. `402` means it is still restricted; see Option C's condition. Then tell us. We will:

1. run the read-only checks in section 4;
2. confirm the step 1 pre-apply check;
3. ask for approval before any migration, SQL or deploy.

## 2. Why the quota ran out

**Cached egress is only Storage.** It is the bytes of files in **public** Storage buckets that Supabase's CDN serves to visitors. The violation is *cached* egress, so the cause is public files that many visitors download again and again, not database queries.

### Public buckets in this project

| Bucket | Size limit per file | Who uploads | Where visitors see the files |
|---|---|---|---|
| `idea-media` | 50 MB (images, audio, video) | Children submitting ideas; organisers (concept pictures) | **City home pages and the ideas pages** (vfi, esk, vxo, riga, IBK) |
| `site-media` | 10 MB (images only) | Site CMS editors | City site images, logos and photos |
| `ibk-media` | 50 MB (images and video) | IBK content editor | IBK content |
| `social-media` | 50 MB (images, MP4, MOV) | Super admins (social posts) | Social media posts that link to the files |
| `skillskolan-site-media` | 50 MB | skillskolan.eu CMS editors | skillskolan.eu |
| `blocks-videos` | 50 MB | blocks.skillskolan.eu editors | blocks.skillskolan.eu. That repository isn't on this machine and wasn't checked. |
| `avatars` | 2 MB | Signed-in users | Profile pictures |

### The most likely cause: full-size idea pictures shown as small thumbnails

The idea cards on the city sites show each idea's concept picture (`idea_submissions.concept_image_url`). That is the original uploaded file, up to 50 MB. A photo from a phone camera is typically several megabytes.

- **Every city home page** has the "Ideas of Young Minds" section in its built-in layout (vfi, esk, vxo, riga, IBK). It shows up to six of the site's published ideas, each with the full-size picture squeezed into a 160-pixel-high box (`src/components/VoteYoungMindsSection.tsx:224`, roboKidovathon).
- **The ideas page** shows a card with the full-size picture for **every** published idea (`src/pages/IdeasVotingPage.tsx:392`). It shows it again in the idea's detail view (`:553`).
- None of these pictures is resized. None is loaded lazily (no `loading="lazy"`), so the browser downloads all of them as soon as the page opens, even ones the visitor never scrolls to.
- Nothing resizes or compresses the picture when it is uploaded (`uploadIdeaMedia` in `src/lib/ideasService.ts`).
- The voting campaign sent families, schools and friends to exactly these pages, many of them more than once.

**Illustration (not a measurement):** six pictures of 3 MB each make about 18 MB per home-page visit. At that rate, the Free plan's 5 GB lasts about 280 home-page visits. The ideas page with 20 published ideas costs about 60 MB per visit. The section is still on the home pages after the vote closes, so this continues after the season ends.

### Other things that can add to it (check in section 4)

1. **Hero videos.** Each city site's hero can play a background video (`hero.video` in the Site CMS). It plays automatically and on a loop, on every home-page visit (`src/components/RefHero.tsx:139` and `:317`). The built-in default is empty. If any site's saved CMS content points this at a video in `ibk-media`, `social-media` or another Supabase bucket, every visit downloads the whole video.
2. **Large CMS images.** Site CMS uploads go to `site-media` unresized (up to 10 MB each). They are saved with a one-year cache lifetime (`src/services/siteCmsService.ts:112`). That helps repeat visitors, but each new visitor downloads every image in full.
3. **IBK, skillskolan.eu and blocks.skillskolan.eu videos.** These are editor uploads of up to 50 MB in `ibk-media`, `skillskolan-site-media` and `blocks-videos`. The built-in lesson videos of skillskolan.eu are served from Hostinger, not Supabase (`src/lib/media.ts` in skillskolan-workshop), and their players load only metadata until someone presses play. Those are fine.

Only the usage page and the checks in section 4 can confirm which of these used the quota. The idea pictures are the only source the code shows loading on every home-page visit, on every city site.

## 3. Preventing a repeat

Items 1–4 are small code changes in the existing upload and display code. They are not new features. Each one needs your approval, a pull request and a deploy, and the deploy is on hold until the 402 is resolved.

| # | Change | Where | Effect |
|---|---|---|---|
| 1 | Add `loading="lazy"` and `decoding="async"` to the idea pictures | roboKidovathon: `VoteYoungMindsSection.tsx`, `IdeasVotingPage.tsx` | The browser downloads only pictures the visitor actually scrolls to |
| 2 | Shrink pictures in the browser before upload: longest side 1600 px, JPEG or WebP, about 85% quality (typically a few hundred KB) | roboKidovathon `uploadIdeaMedia`; SkillSkolan `uploadSiteMedia` (`siteCmsService.ts`), the concept-picture upload and `IbkContentEditor.tsx` | New pictures become a small fraction of their original size |
| 3 | Make small copies (about 600 px) of the pictures that are already published, and use them on the cards | A one-off script that **adds** new files and **changes** `concept_image_url`. This is a production data change. Originals are kept. | Fixes the pictures that are already live. Needs separate approval. |
| 4 | Don't host videos in Supabase Storage. Put hero and lesson videos on YouTube or Vimeo (unlisted is fine) or on the static web host (as skillskolan.eu already does), and paste the link into the CMS. | Editors' guideline; optionally refuse video uploads in the Site CMS and IBK editors | Removes the largest files from Supabase egress |
| 5 | Once on Pro, Supabase's *Image Transformations* can resize on request (`?width=600`) instead of item 3. It is billed per original image; see the pricing page. | Optional | Smaller files without keeping copies |
| 6 | Keep the spend cap on. Look at the Usage page once a week during campaigns (voting, registration). Before a campaign, open the campaign page in the browser's Network tab and check the total transferred. | Process | The overrun is caught before it blocks the sites |

## 4. Read-only checks after service returns

The owner, or we with your approval, runs these in **SQL Editor**. They only read data; nothing is changed. Restricted projects can already list and inspect Storage files in the dashboard (Supabase changelog, 16 December 2026), so the owner can look at bucket sizes in **Storage** even before service returns.

```sql
-- 1. How much each bucket holds
select bucket_id, count(*) as files,
       pg_size_pretty(sum((metadata->>'size')::bigint)) as total,
       pg_size_pretty(max((metadata->>'size')::bigint)) as largest
from storage.objects
group by bucket_id
order by sum((metadata->>'size')::bigint) desc nulls last;

-- 2. The 30 largest files in public buckets
select bucket_id, name, pg_size_pretty((metadata->>'size')::bigint) as size,
       metadata->>'mimetype' as type, created_at
from storage.objects
where bucket_id in ('idea-media','site-media','ibk-media','social-media',
                    'skillskolan-site-media','blocks-videos','avatars')
order by (metadata->>'size')::bigint desc nulls last
limit 30;

-- 3. Published idea pictures and their sizes (what the idea cards load)
select i.public_id, i.title, pg_size_pretty((o.metadata->>'size')::bigint) as size
from public.idea_submissions i
join storage.objects o
  on i.concept_image_url like '%/storage/v1/object/public/' || o.bucket_id || '/' || o.name
where i.published_at is not null and i.unpublished_at is null
order by (o.metadata->>'size')::bigint desc;

-- 4. Any city site whose saved CMS content points at a video in Supabase Storage
select site, version, updated_at
from public.fut_inno_site_content
where content::text ~* 'supabase\.co/storage/v1/object/public/[^"]+\.(mp4|mov|webm)';
```

The **Logs Explorer** also lists the most requested Storage files, for as many days as the plan keeps logs:

```sql
select r.path, count(*) as requests
from edge_logs
  cross join unnest(metadata) as m
  cross join unnest(m.request) as r
where r.path like '/storage/v1/object/public/%'
group by r.path
order by requests desc
limit 50;
```

## Sources

- Pricing: https://supabase.com/pricing
- Billing FAQ: https://supabase.com/docs/guides/platform/billing-faq
- Cost control and spend cap: https://supabase.com/docs/guides/platform/cost-control
- Egress: https://supabase.com/docs/guides/platform/manage-your-usage/egress and https://supabase.com/docs/guides/troubleshooting/all-about-supabase-egress-a_Sg_e
- Restriction stays after the reset: https://supabase.com/kb/troubleshooting/organization-remains-restricted-with-http-402-after-billing-cycle-reset-8fd0c1
- Changing the plan: https://supabase.com/docs/guides/platform/manage-your-subscription
- Storage egress tips: https://supabase.com/docs/guides/storage/production/scaling#egress
- Restricted projects can clean up Storage: https://supabase.com/changelog/restricted-projects-can-clean-up-storage
