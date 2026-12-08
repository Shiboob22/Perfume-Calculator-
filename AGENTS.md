### Context
- Repo: `Shiboob22/Perfume-Calculator-`. The production app is Kyphira (formerly Scent Ledger, before that The Scent Handbook).
- Stack: React + Vite + TypeScript, Supabase, Vercel API routes, Vitest, Playwright, GitHub Actions.
- An earlier redesign branch, `redesign/kyphira`, may exist. Read it before you start, and tell me whether to build on it or start fresh from `main`.
- Who it's for: DIY blenders in MENA who dilute ready-made fragrance concentrate in perfumer's alcohol, weigh it to the gram, rest it and wear it. English and Arabic carry equal weight.
- The app's seven rooms: Bench (calculator at strengths 15, 20, 25 and 30, with Pour Along), Library, Journal (a 90-day rest tracker), Wardrobe, Atlas, Salon, Nose.

### Rules
1. Work on a new branch, `rebrand/identity-l-plus`, off the branch I confirm. Never commit to `main`. Never merge, deploy or push to production without my explicit OK.
2. Don't touch the database schema, Supabase policies, auth, API routes or business logic. Calculator maths stays exactly as it is. This is a visual and verbal rebrand.
3. Before you edit anything, map the codebase: where styles, tokens, fonts, the logo, the favicon and the meta tags live, every page and component that hard-codes a colour or font, and how Arabic/RTL is handled today. Show me that map with your plan.
4. Change things in one place. Put the brand system in design tokens (CSS custom properties, plus the Tailwind config or theme file if the project uses one), then point components at the tokens. No hex values in components.
5. Copy uses only facts about the live product. No invented numbers, results, prices or testimonials. Don't mention pricing or payment. Don't announce a feature that isn't live. Keep evidence labels (Scientific, Plausible, Anecdotal, Myth) on any claim that has one. Never show the owner's personal bottles or collection.
6. Accessibility is part of done: text contrast at least 4.5:1 (3:1 for 24 px and up), visible focus rings, `prefers-reduced-motion` respected, logical properties so RTL mirrors properly.
7. After each phase, run `npm run lint`, `npm run typecheck` (or `tsc --noEmit`), `npm test` and the Playwright suite. Fix what you broke. Update snapshot tests only when the change is intended, and list each one you updated.
8. Do one phase per run. At the end of it, stop and give me a short summary: what changed, the files touched, test results, screenshots of the key screens in English and Arabic, and anything you were unsure about. Wait for my go before the next phase.

### Brand system (locked; use these exact values)

**Idea:** Measured by hand: exact grams, made at the kitchen table. A kitchen print shop, not a laboratory.
**Tagline:** Grams, not guesses. / بالجرام، مش بالتخمين.
**Secondary line:** Make it. Wear it. Know it. / اعملها. حُطّها. اعرفها.

**Colour tokens**

| Token | Hex | Use |
|---|---|---|
| `--k-enamel` | `#F5F1E8` | Page ground, about half of every surface |
| `--k-enamel-raised` | `#FBF8F2` | Cards, panels |
| `--k-hairline` | `#DDD4C2` | Borders, dividers, dashed recipe lines (never text) |
| `--k-ink` | `#232020` | Text, the k in the mark |
| `--k-ink-muted` | `#5F5852` | Secondary text |
| `--k-cobalt` | `#2A4F86` | The kaf, Arabic wordmark, links, dark sections |
| `--k-tomato` | `#D2462E` | The level, primary actions (fills only) |
| `--k-tomato-text` | `#B23A24` | Tomato used as text |
| `--k-mustard` | `#E3B23C` | The level on dark grounds, highlights (never text on enamel) |
| `--k-ready` | `#4C7A4F` | Rested and ready states only |

Share by area: enamel 50, cobalt 20, ink 14, tomato 9, mustard 5, ready 2. Text pairs that pass AA: ink on enamel, cobalt on enamel, enamel on cobalt, ink on mustard.

**Type** (all four are free under the SIL Open Font License; self-host the woff2 files in `brand/fonts/web/`)
- Bricolage Grotesque: display and UI. Display 96/72/56 at weight 800 with −0.05em tracking. Headings 40/32/24 at 800 with −0.03em. Body 17/15 at 400, line height 1.5.
- Courier Prime: every number, unit, weight, percentage, receipt and recipe card. The measuring stays visible.
- Lalezar: Arabic display and the Arabic wordmark كيفيرا.
- Almarai: Arabic body text, line height 1.7.
- Arabic is always the same size as the Latin, never smaller. Latin digits on the Bench; Arabic digits are allowed in Arabic marketing copy.

**Spacing and shape:** an 8 px base (8, 16, 24, 40, 64). Radius 0 for recipe cards, receipts and tables; 14 px for cards and tiles; full pill for the strength chips (15/20/25/30) and buttons.

**Logo** (files in `brand/logo/`; use the SVGs as they are, never redraw them)
- The mark: the Arabic kaf (ك) holds a small Latin k. The kaf's base forms a cup, the cup holds a level, and the level is the strength. The k stands on the level.
- In the app, the level is live data: on a recipe it shows that recipe's strength (15/20/25/30). Brand-level uses show 20%. Never above 30%. If you make the mark a React component, take `strength` as a prop and compute the level height as strength × 50 units in the 120 × 100 grid. Copy the path data from the SVGs; don't invent new geometry.
- Use `Kyphira-Mark_Small-Cut.svg` from 16 to 48 px, the master from 49 px up, the reversed version on cobalt or ink, and `Kyphira-App-Icon` for the PWA icon, the apple-touch icon and the favicon set.
- Lockups: horizontal (mark + kyphira + كيفيرا) in the English header; Arabic-first in the Arabic header. Clear space of two stroke widths around every lockup.

**Voice**
- Lead with the number. Talk like the kitchen. Short, then stop. Arabic is written natively in warm Egyptian, never translated word for word.
- We say: grams, pour, strength, rest, recipe, bottle, bench, stamp, make, wear.
- We never say: lab, formula, elixir, luxury, potion, scientist, chemistry, hack.
- Arabic room names: الترابيزة Bench · المكتبة Library · الدفتر Journal · الدولاب Wardrobe · الأطلس Atlas · الصالون Salon · الأنف Nose.

**Motion**
- The mark lands like a stamp: 108% to 100% in 120 ms.
- The level fills from empty to the strength in 600 ms, ease-out, with no overshoot.
- Numbers type on character by character, like a receipt printing; they never count up.
- With reduced motion, everything appears in its final state.

**Imagery:** real kitchen tables, daylight, hands mid-pour, the scale in frame. Never stock bottles, lab glass, dark luxury still lifes or botanical clip-art. Where there's no photography yet, use the brand's flat shapes and type, not stock.
