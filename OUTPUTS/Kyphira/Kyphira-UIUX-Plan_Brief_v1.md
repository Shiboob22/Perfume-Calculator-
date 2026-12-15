# Kyphira UI/UX plan, after the web enhancements

2026-12-15. This plan covers `main` at `3bcf754`, which holds web enhancement phases 1 to 7. The other agent built phases 4 to 7.

## 1. What I checked

| Check | Result |
|---|---|
| Lint, both typechecks | Pass |
| Vitest | 1,341 passed |
| Build (CI placeholders) and `check:bundle` | Pass |
| e2e, the new specs (`room-gates`, `pour-along-phone`, `room-headers`) and their neighbours (`home-rooms`, `bench-tour`, `app`, `a11y`, `journal-room`, `wardrobe`, `mark`, `batch-states`, `board-sync`, `typography`) | 241 passed, 41 skipped (phone-only or desktop-only), 0 failed |
| The Arabic Bench tour failure in the handover report | Did not happen here: `bench-tour.spec.js` passed |
| Guardrails | Held: the calculation is untouched (golden values pass on the Pour Along receipt), there is no migration and no API change, and no new font (`font-mono` is the existing figures face). The alcohol step has "Keep alcohol away from flame.", previews are labelled "Example" and name no bottle or house, the Nose disclosure stays, and the Salon reads "Private by default". |

I also looked at phone screenshots of every new screen, in English and Arabic: the six sign-in gates, five room headers and the Pour Along steps. The findings below come from those screenshots, not from the tests.

**Process gaps in Phase 7:**
- Phases 4 to 7 went straight to `main` with no PR.
- The draft PR the plan asked for was not opened.
- The screenshots were not saved to `docs/redesign/web-enhancements/`. The report lists them, but only `REPORT.md` was committed.

## 2. Findings from the review

Ranked by how much they get in a user's way.

| # | Where | What is wrong | Fix |
|---|---|---|---|
| R1 | Pour Along, oil and alcohol steps, phone | At a real bench, the field for what the scale says sits under the practice scale and its "Hold to pour" button. That puts it below the first screen. The tomato "Hold to pour" also reads as a second primary action next to Next. | Put the reading field right under the target. Fold the practice scale under a quiet "Practise without a scale" link, open when the device has never logged a batch. |
| R2 | Pour Along, Prepare step | Next is greyed out with no reason given. The caution checkbox that unlocks it is hidden behind the sticky footer. | Add one line above Next that says what is missing ("Tick the caution to go on"). The pour steps already do this (`bench.oil.needActual`). |
| R3 | Every signed-in room, header | "Free · Upgrade" is a filled tomato button on every screen. It reads as the page's main action and competes with the room's one primary. The test does not catch it because it only counts `main .kx-primary`. | Make the plan badge an outlined chip. **Owner call:** this touches the upgrade surface, though not the price or the offer. |
| R4 | Journal, first screen | "Add a note" appears twice: the header button and the Smell today card. | Keep one. Recommended: the header button, with Smell today keeping its card text and the whole card as the link. |
| R5 | Wardrobe, first screen | "Log what I'm wearing" appears twice: the new button and the old "▸ Log what I'm wearing" disclosure under "What to wear". | The button opens the existing form. Remove the disclosure line, not the form. |
| R6 | Journal header figure | "14 / 90 days" does not say which batch it is. The milestone marks are text glyphs (○○○··) that read as noise. The gate says "Day 14 of 90" while the header says "14 / 90 days" (Arabic «يوم 14 / 90»). | Add the batch ("No. 001, day 14 of 90"). Use one wording in both places. Draw the dots the way the batch timeline draws them, `aria-hidden`, keeping the existing label as the text. |
| R7 | Journal gate preview | The labels Day 0 … Month 3 are spaced evenly, but their dots sit at 0, 7, 14, 30 and 90 days. The first three dots overlap, and no label is under its dot. | Place each label at its dot, or label only the two ends and today ("Today: day 14"). |
| R8 | Nose and Atlas gate previews | "Matches:" twice, followed by bars and no words. It reads as broken. | Name the accords, which is allowed because accords are not bottles or houses: "Matches: Amber, Powdery", with only that accord's bar coloured, the same rule as Phase 6. |
| R9 | Salon gate preview | Grey bars look like a loading skeleton, not an example. | Show an example recipe card: "100 mL at 25 %", "rested 28 days" and the pill, all labelled Example. |
| R10 | All gates, phone | The room line is small and sits above the generic "Open the notebook." heading. The example comes after the form and the Home link, so it is off screen on a phone. | Make the room's name the heading and move "Open the notebook." into the lead. On phones, show the preview's key figure in one line under the room line. Keep the full preview where it is. |
| R11 | Wardrobe week strip, Arabic | The days are single letters (س ح ن ث ر خ ج), which are hard to tell apart. | Use short day names (سبت، أحد، اثنين…). They fit at 412 px; check at 320. |
| R12 | Pour Along, Arabic | The target's unit is the Latin "g", but the Journal and Orders use `units.*` («غ»). Back is square and Next is round. | Use `units.g`. Give Back the same shape as Next. |
| R13 | Gate previews | `rounded-full` and `rounded-sm` break the house 2 px corner (`SHAPE`). | Use `SHAPE` and the existing dot style. |
| R14 | Arabic home performance | The handover measured median total blocking time going from 598 to 1,165 ms, and the score from 85 to 75. English improved. | Profile `/ar` before changing anything: RoomsGrid's flag effect, the photos and the Arabic font swap. Fix only what the trace shows. |

## 3. The plan

Same rules as the web enhancements:
- one branch, `claude/uiux-polish`, from `main`, with a draft PR;
- no migration, no API change, no calculation change, no new font or palette;
- EN and AR together, with new Arabic marked as draft;
- every phase green on lint, typecheck, Vitest, build, `check:bundle` and the touched e2e specs;
- stop after each phase.

### Phase A: at the scale (R1, R2, R12)
Users meet these during a real pour, so they come first. All the changes are in `BenchMode.jsx`.
- The reading field goes under the target, and the practice scale folds.
- Next gets a reason line.
- The unit and the Back button match the rest of the app.

e2e: extend `pour-along-phone.spec.js`. The reading field must be above the footer at Pixel 7 and at 320 px, in EN and AR. Prepare must show its reason line. The golden values must still read on the receipt.

### Phase B: one action per first screen (R3, R4, R5)
- Remove the duplicate Journal and Wardrobe actions.
- Restyle the plan badge if the owner agrees.
- Widen the `room-headers` check to count tomato-filled controls anywhere on the first screen, not only `main .kx-primary`.

### Phase C: the Journal figure (R6)
- One wording for the rest day in the header and the gate.
- The batch named in the header figure.
- Drawn dots.

e2e: `room-headers.spec.js`, EN/AR.

### Phase D: gates that explain the room (R7 to R10, R13)
`RoomGatePreview.jsx` and `AuthGate.jsx`:
- labels at their dots;
- accord names in the Nose and Atlas previews;
- an example recipe card for the Salon;
- the room's name as the heading;
- a one-line preview on phones.

e2e: `room-gates.spec.js`, with axe. There must still be no fetch and no name of a bottle, perfume or house.

### Phase E: Arabic details and speed (R11, R14)
- Wardrobe day names.
- The `/ar` profile, then a fix only if the trace points to one.
- Lighthouse on the same build, three runs, before and after.

### Phase F: proof and handover
- Save the screenshots to `docs/redesign/uiux-polish/`, phone and desktop, EN and AR.
- Write `REPORT.md` and open a draft PR with it as the body.
- Also open the missing PR for the web enhancement handover, or attach its screenshots to this one.

## 4. Decisions for the owner

1. **R3:** may the "Free · Upgrade" badge become an outlined chip? (Recommended: yes. The upgrade sheet and its wording stay as they are.)
2. **R4:** which "Add a note" stays? (Recommended: the header button.)
3. **R1:** should the practice scale start folded for everyone, or stay open until the first logged batch? (Recommended: open until the first batch.)
4. Review the Arabic drafts from phases 4 to 6. They are listed in `docs/redesign/web-enhancements/REPORT.md`.

## 5. Not in this plan

These are out of scope here and still the owner's to decide:
- regenerating the photos (the Flow brief is ready);
- the `visual.spec.js` macOS baselines;
- a real iPhone, VoiceOver and TalkBack pass;
- the Nose headline "Ask. It has read your shelf." It is older copy, but it leans towards "the Nose knows". Worth a look with the Arabic review.
