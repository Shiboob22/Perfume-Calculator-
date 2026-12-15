# Kyphira Phase 5 handover

## Scroll scenes

Firefox Desktop and Playwright WebKit with iPhone 15 emulation passed eight cases in English and Arabic at 375 × 812. Each case checks the Origin meter, the three weighing cards and the Ninety days fill at 0%, 50% and 100%, then reverses through the midpoint to the start.

| Engine | Default path | Forced JavaScript fallback |
| --- | --- | --- |
| Firefox | Passed, JavaScript fallback | Passed |
| WebKit | Passed, native CSS timelines | Passed |

At the Origin midpoint, WebKit originally drew the line at 25% in both modes. Giving the shared progress animation an explicit zero-scale start brought the computed fill to 50%. The [54 checkpoint frames](scroll/) cover both locales, all three scenes and three checkpoints in Firefox fallback, WebKit native and WebKit fallback. The Firefox forced case repeats the same fallback path and has the same assertions.

To rerun, build the app and run `npx playwright test -c pw.firefox.config.js e2e/home-scroll-engines.spec.js` and the same command with `pw.webkit.config.js`. Set `PHASE5_CAPTURE=1` to save the forward checkpoints under the test output directory.

## Mobile Lighthouse

Three interleaved Lighthouse 13.8.0 runs per locale and build used Chrome for Testing, local gzip servers and identical production feature flags. The before build was Phase 0 at `d9ffef2`. The after build used the Phase 5 product tree at `c06cabf`, including the Origin keyframe fix. Local browser tests finished before the benchmark started.

| Build and route | Performance runs | Median score | TBT runs (ms) | Median TBT (ms) | Median LCP (ms) | CLS |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| Phase 0 · `/` | 79, 67, 99 | 79 | 850, 3775, 94 | 850 | 1055 | 0.000 |
| Phase 5 · `/` | 100, 91, 85 | 91 | 81, 388, 581 | 388 | 990 | 0.000 |
| Phase 0 · `/ar` | 96, 65, 80 | 80 | 90, 1540, 596 | 596 | 2269 | 0.000 |
| Phase 5 · `/ar` | 94, 85, 73 | 85 | 166, 341, 1579 | 341 | 2151 | 0.000 |

Both locales improved against the same-session Phase 0 replay. Arabic met the median targets of 85 for performance and 600 ms for TBT. Individual Arabic scores on the final build ranged from 73 to 94. In the earlier paired comparison through Phase 4, median scores were 91 → 100 in English and 67 → 80 in Arabic. The historical Phase 0 Arabic median was 90. The Phase 0 replays scored 67 and 80, so the historical score comparison remains inconclusive.

## Linux snapshots and Arabic first visit

The dedicated visual job runs on Ubuntu 24.04 with Playwright’s pinned Chromium. It compares 34 Linux snapshots against references generated in that environment. The macOS references are kept in the repository. This spec runs on Linux.

The Arabic Bench first visit passed four times in Chromium, twice each on phone and desktop. Each run completed all six tour stops and restored the draft. The earlier 25% reading against an expected 30% documented in the [web enhancements report](../web-enhancements/REPORT.md) did not recur.

The final Chromium smoke run covered 64 cases across scroll scenes, accessibility, the Bench tour and the four journeys. Fifty-eight passed on the first pass. Five tour cases and one seller journey passed on a serial retry after timing and readiness failures in the parallel run.

## Motion films

The clips were recorded with Playwright Chromium against the production build and use fixture profiles and catalogue data. The Journal save shows the same ink effect used by Quick Note and Salon. [Phase 1 dropped the header, sandstone and atomiser effects](../MOTION-BRAINSTORM.md#10d-dropped-landing-beats-2026-12-15-owner-do-it) after the home layout changed.

| Effect | English | Arabic |
| --- | --- | --- |
| Home room tile | [EN](films/en-room-tile.mp4) | [AR](films/ar-room-tile.mp4) |
| Room name carry | [EN](films/en-room-name.mp4) | [AR](films/ar-room-name.mp4) |
| Wardrobe answer shadow | [EN](films/en-wardrobe-shadow.mp4) | [AR](films/ar-wardrobe-shadow.mp4) |
| Atlas pyramid | [EN](films/en-atlas-pyramid.mp4) | [AR](films/ar-atlas-pyramid.mp4) |
| Journal ink | [EN](films/en-journal-ink.mp4) | [AR](films/ar-journal-ink.mp4) |
| Empty flacon | [EN](films/en-empty-flacon.mp4) | [AR](films/ar-empty-flacon.mp4) |
| Smell today halo | [EN](films/en-daily-journal-halo.mp4) | [AR](films/ar-daily-journal-halo.mp4) |
| Pour Along meniscus | [EN](films/en-pour-along-meniscus.mp4) | [AR](films/ar-pour-along-meniscus.mp4) |

## Ten-minute phone check

Use Android Chrome and iPhone Safari on the Phase 5 preview. Spend about five minutes on each phone. This check is pending on physical devices.

1. In Full motion, scroll down and back through Origin, Weighing and Ninety days. At roughly halfway through Origin, the line should be halfway across. Check that the last weighing card and resting bottle are reachable without a jump. Open the other language and repeat, checking that Arabic progress starts at the right.
2. Open Bench and start Pour Along. Advance to a target, add weight and check that the reading updates immediately and the liquid line settles when the reading reaches the target band.
3. In Journal, open the first due Smell today card. Check for one halo on the first visit. Save a note and look for the resin-to-ink change.
4. Set motion to Calm and check the home and Pour Along again. Set motion to Off and verify that the scenes still read and the calculator and note controls work with still feedback. Check one public page again with system Reduce Motion enabled.
