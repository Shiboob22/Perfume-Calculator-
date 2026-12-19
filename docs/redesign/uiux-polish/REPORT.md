# Kyphira UI/UX polish handover

The polish started from the Phase 7 web-enhancement handover at `3bcf754`. Phases A–E shipped on `main` through `ad509e9`. Phase F records that release with fresh English and Arabic screenshots and the five original web-enhancement captures. [Release revision](https://github.com/Shiboob22/Perfume-Calculator-/commit/ad509e98bd055e54c4f50b45daf7db11a13ff194)

## Shipped changes

| Phase | What users see | Pull request |
| --- | --- | --- |
| A · Pour Along | The actual reading sits under the target. The collapsible practice scale starts open until the first successful Pour Along batch log in that browser. Prepare explains why Next is disabled, Back shares its shape, and Arabic targets use «غ». | [#57](https://github.com/Shiboob22/Perfume-Calculator-/pull/57) |
| B · First-screen actions | The Upgrade chip uses an outline. Journal keeps Add a note in its header and the Smell today card opens its quick-note sheet. Wardrobe’s header opens the existing form and focuses the bottle picker. Journal and Wardrobe selection outlines distinguish filters from the filled primary action. | [#57](https://github.com/Shiboob22/Perfume-Calculator-/pull/57) |
| C · Journal figure | The header names the batch and shares the sign-in preview’s rest-day wording. Drawn marks distinguish noted, reached, and upcoming milestones, with a localized screen-reader description. | [#58](https://github.com/Shiboob22/Perfume-Calculator-/pull/58) |
| D · Sign-in gates | The room name leads each gate. Phones show a labelled one-line example alongside the full preview below. Journal labels line up with their marks, Atlas and Nose name matched accords, and Salon shows a sample recipe with its privacy pill. | [#59](https://github.com/Shiboob22/Perfume-Calculator-/pull/59) |
| E · Arabic weekdays and home performance | The Wardrobe strip spells out seven short Arabic weekday names. Home creates the ambient audio context when the browser permits autoplay or on the visitor’s first interaction. | [#61](https://github.com/Shiboob22/Perfume-Calculator-/pull/61) |

## Verification

- On `ad509e9`, lint, both TypeScript checks, 1,341 Vitest tests, the production build with CI placeholders, and `check:bundle` passed.
- Playwright recorded 124 passes and four layout-specific skips across the evidence capture and its companion specs. Coverage included the seven-room home layouts, six gates, five signed-in headers, Pour Along, Wardrobe, ambient playback, and the Journal layout regression. The browser checks used headless Chrome and emulated phone viewports.
- The golden receipts read 23.75 g oil, 60.75 g alcohol, and 84.50 g total in the English example, and 5.70 g oil, 19.44 g alcohol, and 25.14 g total in the Arabic example. The alcohol warning, labelled examples, Nose disclosure, and Salon privacy pill are visible in the corresponding screens.
- The main-branch lint, typecheck, unit, build, and bundle job passed. The full GitHub browser job was still running when this report was prepared. [Main CI run](https://github.com/Shiboob22/Perfume-Calculator-/actions/runs/49493410757)

## Arabic mobile performance

The `/ar` trace identified ambient audio context creation during startup. Phase E deferred that work until playback can start. The matched comparison used the same kitchen photos, default build flags, CI placeholders, Lighthouse 13.8.0, Chrome 159, and simulated mobile throttling. Three cold runs per build were alternated on the same local route. [Phase E measurements](https://github.com/Shiboob22/Perfume-Calculator-/pull/61)

| Metric | Before | With Phase E |
| --- | ---: | ---: |
| Median performance score | 69 | 100 |
| Median total blocking time | 2,552 ms | 0 ms |
| Total blocking time by run | 2,552 / 479 / 4,350 ms | 0 / 0 / 254 ms |
| Median largest contentful paint | 1.58 s | 1.58 s |

All three before runs requested the ambient track. The three after runs stayed unactivated and issued zero ambient track requests. The local browser tests confirmed first-touch playback and the saved Stop preference.

## Screenshots

These 67 lossless screenshots show `ad509e9` with fictional signed-in batch and bottle data. The phone and desktop folders each contain the homepage, six sign-in gates, five signed-in room headers, and the Prepare, oil, and alcohol steps of Pour Along. The homepage uses 375 px and 1440 px viewports. The other primary captures use the Pixel 7 and Desktop Chrome projects.

| Viewport | English | Arabic |
| --- | --- | --- |
| Phone | [15 screenshots](https://github.com/Shiboob22/Perfume-Calculator-/tree/793d60c44130db350e65f711e711d0e8fa6ff377/docs/redesign/uiux-polish/screenshots/phone/en) | [15 screenshots](https://github.com/Shiboob22/Perfume-Calculator-/tree/793d60c44130db350e65f711e711d0e8fa6ff377/docs/redesign/uiux-polish/screenshots/phone/ar) |
| Desktop | [15 screenshots](https://github.com/Shiboob22/Perfume-Calculator-/tree/793d60c44130db350e65f711e711d0e8fa6ff377/docs/redesign/uiux-polish/screenshots/desktop/en) | [15 screenshots](https://github.com/Shiboob22/Perfume-Calculator-/tree/793d60c44130db350e65f711e711d0e8fa6ff377/docs/redesign/uiux-polish/screenshots/desktop/ar) |
| 320 px | [Three Pour Along screenshots](https://github.com/Shiboob22/Perfume-Calculator-/tree/793d60c44130db350e65f711e711d0e8fa6ff377/docs/redesign/uiux-polish/screenshots/320px/en) | [Pour Along and the dark Wardrobe strip](https://github.com/Shiboob22/Perfume-Calculator-/tree/793d60c44130db350e65f711e711d0e8fa6ff377/docs/redesign/uiux-polish/screenshots/320px/ar) |

The five original web-enhancement PNGs are included beside their earlier report. Those historical captures show the English and Arabic homepages, the English Bench sign-in gate, and Pour Along in both languages. [Original handover and captures](https://github.com/Shiboob22/Perfume-Calculator-/tree/793d60c44130db350e65f711e711d0e8fa6ff377/docs/redesign/web-enhancements)

## Arabic copy for review

| Screen | Draft copy |
| --- | --- |
| Pour Along | جرّب من غير ميزان · علّم على خانة التنبيه عشان تكمّل |
| Journal batch figure | {batch}، {progress} |
| Sign-in examples | المطابقات: عنبري، بودري · المجموع {grams} {unit} · {days} أيام من الارتداء · 100 مل بتركيز 25% · ارتاحت 28 يوم |
| Wardrobe week | سبت، أحد، اثنين، ثلاثاء، أربعاء، خميس، جمعة |

The earlier Phase 4–6 draft strings are in the web-enhancement report’s copy-review section. [Earlier Arabic draft list](https://github.com/Shiboob22/Perfume-Calculator-/blob/793d60c44130db350e65f711e711d0e8fa6ff377/docs/redesign/web-enhancements/REPORT.md#copy-review)
