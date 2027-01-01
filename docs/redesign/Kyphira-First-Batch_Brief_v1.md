# Sign-up to first batch: design brief v1

2026-12-31. Confirmed by the owner ("Build it") and built 2027-01-01; "What happens today" below describes the version before it.

## The idea

**The first pour is the tour.** Someone with oil, alcohol and a scale in front of them goes straight to the Bench and starts pouring. Pour along already teaches every step while they do it, so nothing needs to be explained first.

## Who and what for

- A new DIY blender on a phone, ready to pour now (owner's belief, 2026-12-31).
- Their one job: correct grams, a poured bottle, and a batch saved as No. 001.

## What happens today

Walked on 2026-12-31: a fake Free account with no batches, production's flags, a local dev server on `main` (`9e83cc9`), Pixel 7 size and 1280 px, English and Arabic.

| Finding | Detail |
|---|---|
| 10 taps before the Bench is theirs | 4 questions, then a 6-stop tour that starts by itself. Skipping both takes 2. |
| The tour ends on the price list | Stop 6 opens the Pro sheet, "Let it rest, then sell it", before anything is poured, even to someone who just answered "No, it is for me". |
| The way to pour is three screens down | "Start bench mode" is 2,447 px down a 3,736 px phone page, under the date and the optional details. |
| Log is a dead button | Greyed out until a name is typed, and the name field is about 2,200 px above it. Pour along saves without a name. |
| One thing, two names | The tour says "Pour along"; the button says "Start bench mode". |
| Two Next buttons | On phones, tour stop 4 stacks its own Back and Next on top of Pour along's. |
| Asked twice | A visitor who picks a bottle on the home page is still asked their bottle size after signing in. |

**How strong is the evidence?** Weak on numbers. One account finished (or skipped) the questions and logged nothing. The other signed up in the week of 21 September, before onboarding reached production on 2 October, so the baseline's "sign-up to onboarding drop" says nothing about these screens. The case for this change is the walk above, not the funnel.

## What changes

1. **No questions before the Bench.** After sign-in the Bench opens at once, at the bottle chosen on the home page or in the link, otherwise 50 mL (the size the questions preselect today).
   - Unit and size: already on the Bench. The first logged bottle becomes the saved usual one if none is set.
   - Language: the page's own language is saved quietly.
   - Selling: stays in Account and in the Bench's "Selling these?" section.
2. **The tour waits to be asked.** It no longer starts by itself. "Take the tour" stays on the Bench until the first batch, then in More and Account. Its six stops do not change.
3. **Move "Start bench mode" up, and call it "Pour along" everywhere.** It sits directly under Strength as the main button, at every width. Moved, not duplicated. "Log this batch" stays in the readout as the quieter choice for people who have already poured.
4. **Log is never dead.** With no name, pressing it goes to the name field and shows the existing line, "Add a name to log this batch."
5. **Pour along asks for the name at the end**, on its Log step, only when there is none. Still optional, as now.
6. **Pour along's first step says what the weights assume:** the family and its density, with a way back to change it. Fresh is preselected at 0.87 g/mL; an amber oil is 1.02. For 50 mL at 20% that is 8.70 g against 10.20 g of oil, and a faster path makes an unnoticed default easier to pour.

After Log, the only next step offered is the first Journal note, which exists today. No Pro sheet opens by itself before a first batch.

## What must keep working

- The invite code (`signup_ref`) and `onboarded_at` are saved by the questions today. They must be saved on first arrival instead, or "Bring a friend" stops paying out. "A friend invited you…" moves to the Bench until the first batch.
- `onboarded_at` will then mean "opened the app". Say so in `scripts/funnel.sql` and the next baseline.
- Links with values, "Make again", saved formulas, Blend, a saved usual bottle, and Pricing's return to Account all behave as they do now.

## States

| State | Behaviour |
|---|---|
| Profile cannot be read or saved | The Bench still opens; saving is tried again on the next visit |
| Offline at Log | Queued on the phone, as now |
| Bottle or strength not valid | Pour along is off and says why |
| Long or Arabic name | Wraps or truncates without moving the button |
| Existing accounts | Same Bench; nobody sees the questions or the automatic tour |

## Left alone

The calculation and densities, the caution tick, Pour along's seven steps, Free versus Pro, prices, the sign-in page, and the look: no new colours, type, motion or components. The pinned result strip stays display-only.

## Cost

Mostly removal. No migration, no API change, no new flag (undo is a revert). A few new or changed strings in English and Arabic; Arabic as drafts. Tests that expect the questions or the automatic tour need updating: `bench-tour`, `blend-loop`, `counted-flows`, `invite`, `signed-in`, plus any that look for "Start bench mode".

## How we will know

- Counted in a test: taps before a new account can start pouring go from 10 to 0; Pour along is one tap; a named batch can be logged directly in 2 taps, down from 12.
- Then run `docs/experiments/five-user-test.md` (no run is recorded yet). Proposed bar: four of five people log a batch without help. Three accounts cannot show a rate, so this is the real test.

## Picks to correct if wrong

- 50 mL as the first bottle.
- "Pour along" as the one name, not "bench mode".
- The questions go completely, rather than shrinking to one.
