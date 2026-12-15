# Kyphira web enhancements handover

The implementation is already on `main` through `ba95b36`. This handover compares that release with `89f27c1`, the commit before Phase 1.

## Shipped work

| Phase | Changes on main |
| --- | --- |
| 1 · Contrast | Added contrast assertions and light and dark accessibility coverage. Retained the selected tomato fill, which measured 4.51:1 with its white label. |
| 2 · Room navigation | Named the Bench, Library, and Journal consistently and added the “All seven rooms” jump link. The phone app bar keeps short room labels. |
| 3 · Homepage | Replaced the sideways room plates with one responsive grid shared by both homepage layouts. Added bilingual room names, the trust strip, the closing line, and the evidence badge on the live Bench. |
| 4 · Sign-in gates | Gave signed-out room links a room-specific heading and a labeled example. The Bench reused its existing 100 mL at 25% example. The Library remains public. |
| 5 · Pour Along | Enlarged phone targets in Courier Prime, announced target changes, kept Next in reach, and added the flame warning on the alcohol step. |
| 6 · Room headers | Paired English and Arabic room names, surfaced the Journal’s rest figure and note action and the Wardrobe’s week of wears and wear action, and highlighted the applied Atlas accord. Kept the Nose disclosure and put “Private by default” in the Salon header. |
| 7 · Handover | Verified the released implementation and captured the mobile comparison and local screenshots for review. |

## Verification

- Lint, both TypeScript checks, 1,341 Vitest tests, production build, and bundle inspection passed.
- The Phase 7 rerun of the full GitHub Playwright suite on `ba95b36` passed with 1,034 passed and 158 skipped. The local parallel run was stopped after Journal timeouts. All three affected Journal cases and both Pour Along walkthroughs passed in a serial run. The local Arabic first-visit Bench tour still failed its pre-tour check, which read 25% against the expected 30%. [Release CI rerun](https://github.com/Shiboob22/Perfume-Calculator-/actions/runs/49464272425)
- The local capture files are `home-en.png`, `home-ar.png`, `bench-sign-in-en.png`, `pour-along-en.png`, and `pour-along-ar.png` in this directory.

## Scope held

The released work stayed within the existing rooms and brand system. The Shop, 3D pour, motion lab, pricing and plan behavior, and Arabic digit preference were outside this brief. The calculator, handbook content, authentication, API routes, database schema, and Supabase policies were outside the handover changes. The photo brief remains on the feature branch.

## Mobile Lighthouse

Lighthouse 13.8.0 ran three times for each route and commit with the mobile preset and simulated throttling in local headless Chrome. Both production builds used the same CI placeholders and default build flags. The table shows medians with observed performance-score ranges. These are local lab results.

| Route | Performance before | Performance after | LCP before → after | TBT before → after | CLS before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| English `/` | 75 (56–79) | 81 (81–85) | 1.58 → 1.58 s | 877 → 708 ms | 0 → 0 |
| Arabic `/ar` | 85 (71–85) | 75 (73–76) | 1.58 → 1.58 s | 598 → 1,165 ms | 0.012 → 0 |

Accessibility, Best Practices, and SEO each scored 100 in all twelve runs. The Arabic median performance score fell by 10 points and median total blocking time increased. The Arabic score ranges overlap. Mobile field performance was outside this local audit.

**Rechecked 2026-12-15: no Arabic regression.** Both commits were built with the eight production flags and `/ar` was run five times on each, interleaved so background load fell on both alike (Lighthouse 13.8.0, mobile, load average about 6). `89f27c1`: scores 69–82, median 75, TBT median 1,093 ms. `ad509e9` (main): scores 76–93, median 90, TBT median 328 ms. The entry bundle grew by under 1 KB gzipped and the Arabic HTML shrank. Three runs of one build gave TBT from 41 to 1,922 ms, so the drop in the table above is load noise. What varies is one task: hydration in the entry bundle (react-dom 127 KB, the English catalog 95 KB, the guide and legal text 69 KB, minified), which takes 100 ms on a quiet machine and up to 1.7 s on a loaded one. `scripts/check-bundle.mjs` now fails the build if the entry bundle passes 176 KB gzipped.

## Copy review

The table lists strings added or updated in the two message catalogs since the baseline. The Arabic column is draft copy for owner review. The `.other` keys intentionally contain the alternate language. The wide app bar reuses the public Bench and Journal labels.

<details>
<summary>English and Arabic strings</summary>

| Message key | English catalog | Arabic catalog (draft) |
| --- | --- | --- |
| `app.tabs.calculator` | Bench | <span lang="ar" dir="rtl">الترابيزة</span> |
| `atlas.search.matchedAccord` | Matched accord: {accord} | <span lang="ar" dir="rtl">الأكورد اللي طابق البحث: {accord}</span> |
| `auth.gate.example` | Example | <span lang="ar" dir="rtl">مثال</span> |
| `auth.gate.matches` | Matches: | <span lang="ar" dir="rtl">المطابقات:</span> |
| `auth.gate.milestones` | Day 0<br>Week 1<br>Week 2<br>Month 1<br>Month 3 | <span lang="ar" dir="rtl">اليوم 0<br>الأسبوع الأول<br>الأسبوع الثاني<br>الشهر الأول<br>الشهر الثالث</span> |
| `auth.gate.namesHidden` | Perfume names are hidden in this example. | <span lang="ar" dir="rtl">أسماء العطور مخفية في المثال ده.</span> |
| `auth.gate.noseQuery` | warm, powdery | <span lang="ar" dir="rtl">دافئ وبودري</span> |
| `auth.gate.wardrobeWeek` | A week of wear, on unnamed bottles. | <span lang="ar" dir="rtl">أسبوع من الارتداء، على زجاجات بلا أسماء.</span> |
| `auth.sendLink` | Email me a sign-in link | <span lang="ar" dir="rtl">ابعتلي لينك الدخول</span> |
| `batches.empty` | No batches logged yet. Calculate a blend on the Bench, then choose “Log this batch”. | <span lang="ar" dir="rtl">لم تُسجَّل أي دفعة بعد. احسب خلطة على الترابيزة، ثم اختر «سجّل هذه الدفعة».</span> |
| `batches.emptyAction` | Open the Bench | <span lang="ar" dir="rtl">افتح الترابيزة</span> |
| `bench.after.calculator` | Back to the Bench | <span lang="ar" dir="rtl">العودة إلى الترابيزة</span> |
| `bench.alcohol.warning` | Keep alcohol away from flame. | <span lang="ar" dir="rtl">أبعد الكحول عن اللهب.</span> |
| `bench.noPlan` | Set up a batch on the Bench first, then start bench mode from there. | <span lang="ar" dir="rtl">جهّز دفعة على الترابيزة أولًا، ثم ابدأ وضع العمل من هناك.</span> |
| `bench.tare.target` | After tare | <span lang="ar" dir="rtl">بعد التصفير</span> |
| `bench.targetAnnouncement` | {step}. Aim for {grams} grams. | <span lang="ar" dir="rtl">{step}. المطلوب {grams} جرام.</span> |
| `errors.invalid_batch` | A number in this batch does not add up (an amount at zero, a strength outside 0–100%, or totals that differ). Check the Bench and try again. | <span lang="ar" dir="rtl">في هذه الدفعة رقم غير منطقي (كمية صفر، أو نسبة خارج 0–100%، أو مجاميع غير متطابقة). راجع الترابيزة ثم حاول مجددًا.</span> |
| `errors.missing_fields` | Some of this batch's numbers are missing. Check the Bench and try again. | <span lang="ar" dir="rtl">بعض أرقام هذه الدفعة ناقصة. راجع الترابيزة ثم حاول مجددًا.</span> |
| `journal.page.roomRest` | {days} days | <span lang="ar" dir="rtl">{days} يوم</span> |
| `onboarding.bottle.hint` | The Bench opens at this size. | <span lang="ar" dir="rtl">ستفتح الترابيزة على هذا الحجم.</span> |
| `onboarding.finish` | Open the Bench | <span lang="ar" dir="rtl">افتح الترابيزة</span> |
| `onboarding.sells.hint` | Selling adds cost, packaging and margin to the Bench (Pro). You can change this any time. | <span lang="ar" dir="rtl">البيع يضيف التكلفة والتغليف والهامش إلى الترابيزة (Pro). يمكنك تغيير ذلك في أي وقت.</span> |
| `onboarding.title` | Four questions, then the Bench. | <span lang="ar" dir="rtl">أربعة أسئلة، ثم الترابيزة.</span> |
| `orders.lead` | Orders from your buyers, grouped into mixes: the same scent at the same strength is weighed once. The grams come from the Bench. | <span lang="ar" dir="rtl">طلبات زبائنك مجمّعة في خلطات: العطر نفسه بالتركيز نفسه يوزن مرة واحدة. الأوزان من الترابيزة.</span> |
| `recipe.ctaLead` | Opens the Bench at this family, strength and bottle size. | <span lang="ar" dir="rtl">يفتح الترابيزة على هذه العائلة والتركيز وحجم الزجاجة.</span> |
| `search.blend` | Blend this on the Bench | <span lang="ar" dir="rtl">اخلطه على الترابيزة</span> |
| `search.familyTitle` | Family used by the Bench for density and concentration | <span lang="ar" dir="rtl">العائلة التي تستخدمها الترابيزة للكثافة والتركيز</span> |
| `site.compounding.rooms.atlas.other` | <span lang="ar" dir="rtl">الأطلس</span> | The Atlas |
| `site.compounding.rooms.bench.other` | <span lang="ar" dir="rtl">الترابيزة</span> | The Bench |
| `site.compounding.rooms.groups.know` | Know it | <span lang="ar" dir="rtl">اعرفها</span> |
| `site.compounding.rooms.groups.make` | Make it | <span lang="ar" dir="rtl">اعملها</span> |
| `site.compounding.rooms.groups.share` | Share it | <span lang="ar" dir="rtl">شاركها</span> |
| `site.compounding.rooms.groups.wear` | Wear it | <span lang="ar" dir="rtl">حُطّها</span> |
| `site.compounding.rooms.journal.line` | Track each batch's rest. | <span lang="ar" dir="rtl">تابع راحة كل خلطة.</span> |
| `site.compounding.rooms.journal.name` | The Journal | <span lang="ar" dir="rtl">الدفتر</span> |
| `site.compounding.rooms.journal.other` | <span lang="ar" dir="rtl">الدفتر</span> | The Journal |
| `site.compounding.rooms.library.other` | <span lang="ar" dir="rtl">المكتبة</span> | The Library |
| `site.compounding.rooms.nose.other` | <span lang="ar" dir="rtl">الأنف</span> | The Nose |
| `site.compounding.rooms.salon.other` | <span lang="ar" dir="rtl">الصالون</span> | The Salon |
| `site.compounding.rooms.salon.pill` | Private by default | <span lang="ar" dir="rtl">خاص افتراضيًا</span> |
| `site.compounding.rooms.wardrobe.other` | <span lang="ar" dir="rtl">الدولاب</span> | The Wardrobe |
| `site.compounding.sceneLabel` | The batch, weighed: oil, alcohol and the rooms | <span lang="ar" dir="rtl">خلط العطر بالوزن وغرف كيفيرا</span> |
| `site.guides.benchCtaLead` | Set the bottle on the Bench, then Start bench mode: one step per screen, big numbers, for a phone next to the scale. | <span lang="ar" dir="rtl">حدّد الزجاجة على الترابيزة، ثم ابدأ وضع العمل: خطوة في كل شاشة وأرقام كبيرة، لهاتف بجوار الميزان.</span> |
| `site.guides.metaTitle` | The Library — Kyphira | <span lang="ar" dir="rtl">المكتبة — كيفيرا</span> |
| `site.guides.openCalc` | Open on the Bench | <span lang="ar" dir="rtl">افتح على الترابيزة</span> |
| `site.guides.title` | The Library | <span lang="ar" dir="rtl">المكتبة</span> |
| `site.home.bench.evidence` | Evidence: Plausible | <span lang="ar" dir="rtl">الدليل: مرجّح</span> |
| `site.home.bench.strength` | Handbook strengths | <span lang="ar" dir="rtl">تركيزات الكتيّب</span> |
| `site.home.closing.title` | Your next bottle, by the gram. | <span lang="ar" dir="rtl">إزازتك الجاية، بالجرام.</span> |
| `site.home.faq` | [object Object]<br>[object Object]<br>[object Object]<br>[object Object] | <span lang="ar" dir="rtl">[object Object]<br>[object Object]<br>[object Object]<br>[object Object]</span> |
| `site.home.free` | Free to start. | <span lang="ar" dir="rtl">ابدأ مجانًا.</span> |
| `site.home.lead` | Pick a bottle size and strength. Get the grams of fragrance concentrate and perfumer’s alcohol to put on your scale. | <span lang="ar" dir="rtl">اختار حجم الزجاجة وتركيز العطر. الترابيزة هتقول لك توزن كام جرام من مركّز العطر وكام جرام من كحول العطور.</span> |
| `site.home.trust` | Numbers from The Scent Handbook, Vol. III<br>Every claim keeps its evidence label<br>English and Arabic, built both ways<br>Free to start. | <span lang="ar" dir="rtl">الأرقام من The Scent Handbook، الجزء الثالث<br>كل معلومة عليها درجة الدليل<br>عربي وإنجليزي، كل واحد معمول لوحده<br>ابدأ مجانًا.</span> |
| `site.home.trustLabel` | Why Kyphira | <span lang="ar" dir="rtl">ليه كيفيرا</span> |
| `site.nav.calculator` | The Bench | <span lang="ar" dir="rtl">الترابيزة</span> |
| `site.nav.guides` | The Library | <span lang="ar" dir="rtl">المكتبة</span> |
| `site.nav.journal` | The Journal | <span lang="ar" dir="rtl">الدفتر</span> |
| `site.nav.rooms` | All seven rooms | <span lang="ar" dir="rtl">الغرف السبع</span> |
| `site.pricing.core` | The Bench, the bench method and every guide | <span lang="ar" dir="rtl">الترابيزة وطريقة العمل وكل الأدلة</span> |
| `upgrade.rows.bench` | The Bench, bench mode and presets | <span lang="ar" dir="rtl">الترابيزة ووضع العمل والإعدادات المسبقة</span> |
| `wardrobe.today.chooseBottle` | Which bottle did you wear? | <span lang="ar" dir="rtl">حطّيت عطر إيه؟</span> |
| `wardrobe.today.logWearing` | Log what I'm wearing | <span lang="ar" dir="rtl">سجّل العطر اللي حطّيته</span> |
| `wardrobe.weekWear` | This week's wears | <span lang="ar" dir="rtl">لبس الأسبوع ده</span> |

</details>
