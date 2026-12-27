# Supabase: restore the database for iniac.se and the Future Innovators sites (owner checklist)

**For:** an **Owner** of the Supabase organisation that holds project `qixtptnyiojeoehtzmal`. It takes about 15 minutes. If you upgrade, you need a payment card.

**Status on 23 December 2026:**
- **Blocked:** the database and sign-in. They answer *HTTP 402: "Service for this project is restricted… exceed_cached_egress_quota"*.
- **Still working:** file storage.
- **Effect:**
  - the sites can't load ideas or their saved content, and can't take registrations;
  - the Admin Panel sign-in doesn't work.

**Why:** visitors downloaded more public files (mostly full-size idea pictures) than the plan includes.

Details and sources are in [supabase-402-recovery.md](supabase-402-recovery.md).

## Checklist

1. [ ] **Look up the billing details.** Sign in at supabase.com and open **Organization → Billing**. Write down:
   - the plan (Free or Pro);
   - whether the **spend cap** is on;
   - the billing cycle dates. The day after the cycle ends is when usage resets.
2. [ ] **Check the usage.** Open **Organization → Usage**.
   - For each project, check *Cached Egress* against its limit and note the busiest days.
   - Count the active projects.
   - **Take a screenshot of this page for us.** It confirms the cause.
3. [ ] **Choose how to lift the block.** Prices are as read on supabase.com on 21 December 2026; check the pricing page.

   | Option | When the sites work again | Cost |
   |---|---|---|
   | **Recommended: upgrade to Pro, spend cap ON** | Immediately | $25 a month, plus about $10 a month for each active project after the first. Includes 250 GB of cached egress (Free: 5 GB). |
   | Already on Pro: turn the spend cap off | Immediately | $0.03 per GB of cached egress above 250 GB, with no upper limit while the cap is off |
   | Wait for the usage reset | At the next billing cycle, and only if all usage is then under its limits | Nothing, but the same pages will use up the quota again until the fixes are deployed |

4. [ ] **Make the change.**
   - To upgrade: **Billing → Subscription plan → Change subscription plan → Pro**.
   - Then check **Billing → Cost Control**: *Spend cap* should be **on**.
5. [ ] **Check that it worked.** Open https://vfi.iniac.se/ideas: the idea cards should load. Or sign in to the Admin Panel. Or ask us to check.
6. [ ] **Tell us:**
   - the option you chose and when;
   - the usage screenshot.

## Please don't

- **Delete files in Storage to fix this.** The quota counts what was already downloaded this cycle, so deleting files doesn't lift the block.
- **Ask Supabase support for more time.** Supabase states that it can't extend grace periods.
- **Run any migration or SQL from the open pull requests** (for example the season closure, abilita-edu-trust/iniac PR 107). Those wait for checks and approval once service is back.

## What happens after you tell us

1. **Read-only checks.** With your OK, we run read-only checks: bucket sizes, the largest files, and which pictures the sites load.
2. **Fixes as separate changes.** We propose the fixes that stop a repeat as separate changes, each for approval:
   - pictures load only when scrolled to;
   - uploads are shrunk before saving;
   - videos are hosted outside Supabase.
3. **The release continues** in the agreed order. Season closure (PR 107) comes first, after review.
