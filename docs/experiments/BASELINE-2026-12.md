# Baseline, 2026-12-22

`scripts/funnel.sql` on production, all time (counts only):

| Sign-up week | Signed up | Onboarded | Logged a batch | Activated (7 d) | Came back | Median h to first | Source |
|---|---|---|---|---|---|---|---|
| 2026-09-14 | 1 | 1 | 1 | 1 | 1 | 113.8 | direct |
| 2026-09-21 | 1 | 0 | 0 | 0 | 0 | – | direct |
| 2026-11-23 | 1 | 1 | 0 | 0 | 0 | – | direct |

Three accounts in all (one more than on 2026-11-24).

## Since the last baseline

One new sign-up, in the week of 2026-11-23 (direct, no invite link). Unlike
the September drop-off, this account finished onboarding but has logged no
batch. Whether its 7 days are over depends on the exact sign-up day; it is
not activated today.

The first account's median hours to first batch reads 113.8 here against 22.7
in November. One account, so the median is that account's own figure; the
difference is unexplained (not investigated: the run is read-only counts).

## Top of the funnel: no data

Vercel's API still answers `web_analytics_not_enabled` for
scent-handbook-app (2026-11-24 to 2026-12-22): no visit counts, total or by
page. Not enabled by this run. Owner: Vercel → project → Analytics → Enable.

| Page | Visits |
|---|---|
| – | no data |

## What this baseline can say

Nothing about rates: three accounts is not a sample. Paths only:

- Account 1 (owner): onboarded, logged a batch, came back.
- Account 2: signed up, never onboarded.
- Account 3: onboarded, no batch yet.

The stall to look at next has moved: **onboarding → first batch** (account 3),
besides the older sign-up → onboarding drop (account 2). With Analytics still
off, there is no way to tell how many visitors never sign up at all.
