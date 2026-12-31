---
name: Kyphira
description: A kitchen print shop for blending your own perfume by the gram.
colors:
  enamel: "#F5F1E8"
  enamel-raised: "#FBF8F2"
  white: "#FFFFFF"
  sand: "#EDE7DB"
  hairline: "#DDD4C2"
  ink: "#232020"
  ink-muted: "#5F5852"
  cobalt: "#2A4F86"
  tomato: "#D2462E"
  tomato-text: "#B23A24"
  mustard: "#E3B23C"
  ready: "#4C7A4F"
  night-card: "#302B29"
  night-raised: "#3C3633"
  night-line: "#776B61"
  night-field: "#A19383"
  night-danger: "#FFA892"
  photo-night: "#141211"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Almarai, system-ui, sans-serif"
    fontSize: "96px"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.05em"
  display-arabic:
    fontFamily: "Lalezar, Bricolage Grotesque, Almarai, system-ui, sans-serif"
    fontSize: "96px"
    lineHeight: 1.2
    letterSpacing: "normal"
  headline:
    fontFamily: "Bricolage Grotesque, Almarai, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bricolage Grotesque, Almarai, system-ui, sans-serif"
    fontSize: "28px"
    lineHeight: 1.2
  body:
    fontFamily: "Bricolage Grotesque, Almarai, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
  body-arabic:
    fontFamily: "Almarai, Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.7
  body-small:
    fontFamily: "Bricolage Grotesque, Almarai, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "Bricolage Grotesque, Almarai, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  label:
    fontFamily: "Bricolage Grotesque, Almarai, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
    letterSpacing: "0.15em"
  figure:
    fontFamily: "Courier Prime, Almarai, ui-monospace, monospace"
    fontSize: "32px"
    fontWeight: 400
    lineHeight: 1
  figure-pour:
    fontFamily: "Courier Prime, Almarai, ui-monospace, monospace"
    fontSize: "clamp(56px, 18vw, 96px)"
rounded:
  recipe: "0"
  input: "8px"
  card: "14px"
  pill: "9999px"
spacing:
  "1": "8px"
  "2": "16px"
  "3": "24px"
  "5": "40px"
  "8": "64px"
components:
  button-primary:
    backgroundColor: "{colors.tomato}"
    textColor: "{colors.white}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.tomato-text}"
    textColor: "{colors.white}"
  button-primary-disabled:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.ink-muted}"
  button-secondary:
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-secondary-hover:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.ink}"
  chip:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.tomato}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.input}"
    padding: "0 12px"
    height: "48px"
  card:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "20px"
  receipt:
    backgroundColor: "{colors.enamel-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.recipe}"
    padding: "24px"
  room-tile:
    backgroundColor: "{colors.photo-night}"
    textColor: "{colors.enamel}"
    rounded: "{rounded.card}"
    padding: "24px"
---

# Design System: Kyphira

## Overview

**Creative North Star: "The Kitchen Print Shop"**

Kyphira measures perfume by hand, in exact grams, at the kitchen table. The brand rule says it in one line: a kitchen print shop, not a laboratory. The page is the enamel of a kitchen tabletop. The inks are flat and few, laid down like a print run: cobalt, tomato, mustard and black. Every weight is typed on a receipt.

Two materials carry the interface. **Print** is the display type, the flat colour bands, the pills and the 14 px cards. **Paper** is the receipt: square corners, dashed rules, Courier figures, one solid bar of colour along the top. Print holds words and choices. Paper holds what the scale should read. A person at the bench, phone beside the scale, can find the number without reading the page.

English and Arabic are one design. Arabic sets at the same size as Latin, the layout mirrors, and the numbers on the Bench stay in Latin digits. The dark edition keeps the same inks on a near-black ground, with mustard taking over from cobalt for links and focus. It follows the device until the person picks a theme.

**Key Characteristics:**

- Warm enamel ground and flat inks. The only gradient behind words is the dark scrim that keeps them readable on a photograph.
- Heavy, tight display type (weight 800) against quiet 17 px body text.
- Courier Prime for every number, unit, weight and percentage.
- Square receipts beside round pills and 14 px cards.
- One tomato main action at a time, always white on tomato.
- Real kitchen photographs in daylight, with the scale in frame.
- Mostly flat. The shared Card carries a soft paper shadow; receipts, bands and room tiles carry none.

## Colors

Four printing inks on enamel, plus one green that means a batch has rested.

### Primary

- **Tomato** (#D2462E): the main action and the selected choice. Always with white text (4.51:1). It also fills the level in the logo on light grounds, and the oil in the ratio bar.
- **Deep Tomato** (#B23A24): tomato as text, the hover state of the main action, and errors on light grounds (5.29:1 on enamel).

### Secondary

- **Cobalt** (#2A4F86): the ink of the handbook. Links, focus rings, the bar along the top of a receipt, the current room in the app menu and full-width bands such as the ninety days on the home page. With enamel text it reads at 7.27:1.

### Tertiary

- **Mustard** (#E3B23C): the accent on dark grounds. It sets the gram targets and group labels over photographs and marks the sample batch while it rests. Small text on mustard is ink (8.24:1). In the dark edition it becomes the ink for links, focus and the logo's level.
- **Ready Green** (#4C7A4F): a batch that has rested, and the ring around the best day on the home page's sample curve.

### Neutral

- **Enamel** (#F5F1E8): the page.
- **Raised Enamel** (#FBF8F2): cards, receipts and the site header.
- **White** (#FFFFFF): fields and unselected choices, one step above a card.
- **Sand** (#EDE7DB): disabled controls and quiet hovers.
- **Hairline** (#DDD4C2): decorative rules and card edges. Too light to mark a control on its own.
- **Ink** (#232020): text on light grounds, the current link in the public header, and the page in the dark edition.
- **Muted Ink** (#5F5852): secondary text and the border of every field (6.20:1 on enamel).
- **Night Card** (#302B29), **Night Raised** (#3C3633), **Night Line** (#776B61), **Night Field** (#A19383), **Night Danger** (#FFA892): the dark edition's surfaces, rules, field borders and errors. Its text is Enamel, its secondary text Hairline.
- **Photo Night** (#141211): the ground behind full-width photographs, and the colour of the scrim over them.

### Named Rules

**The Print Run Rule.** Colour share by area: enamel 50, cobalt 20, ink 14, tomato 9, mustard 5, ready 2. Tomato is loud because there is little of it.

**The White on Tomato Rule.** Small text on tomato is white. Enamel on tomato (4.00:1), mustard on cobalt (4.18:1) and enamel on ready (4.43:1) are for text of 24 px and up only.

**The Earned Green Rule.** Ready green appears when the resting is done. It is never a general "success" colour and never decoration.

**The Never Colour Alone Rule.** A selected choice also changes its edge, and a state also has a word. In the dark edition a selected tomato pill stands at only 2.63:1 against its neighbours, so the mustard edge carries it.

**The No Hex Rule.** Components use tokens: `--c-*` for roles that change with the theme, `--k-*` for the fixed inks. The values live in `src/brand-tokens.js`, `src/styles/brand-tokens.css` and `src/lib/theme.js`.

## Typography

**Display Font:** Bricolage Grotesque (Lalezar in Arabic)
**Body Font:** Bricolage Grotesque (Almarai in Arabic)
**Figure Font:** Courier Prime

**Character:** One sturdy grotesque does the talking, very heavy and tight at the top and plain at reading size. Courier Prime is the typewriter on the receipt. When the eye meets Courier, it has found a number to act on.

### Hierarchy

- **Display** (800, 56 / 72 / 96 px at phone / 640 px / 1024 px, line height 1.04, -0.05em): one line of voice at the top of a public page. On the photo-led home it grows to 120 px.
- **Headline** (800, 24 / 32 / 40 px at the same steps, 1.2, -0.03em): section and room headings. Arabic sets at line height 1.3 with normal tracking.
- **Title** (28 px / 1.2, with a 22 px / 28 px step below it): card and dialog titles.
- **Body** (400, 17 px, 1.5): interface text and short copy. Long guides use 19 px at 1.7 in a 66-character measure (`.measure`). A hero lead stops at 54 characters.
- **Small** (400, 15 px, 1.5): the public navigation and supporting lines. Notes and hints go down to 13 px and 12 px.
- **Control** (14 px, 500 to 600): buttons, chips and field labels.
- **Label** (400, 12 px, 0.15em, uppercase): names above a figure or a group, as printed on a form. In Arabic the capitals and tracking are dropped and the size goes up to 13 px.
- **Figure** (400, 26 / 32 px, Courier Prime): weights and results. While pouring, the target fills the screen at 56 to 96 px.

### Named Rules

**The Typewriter Rule.** Every number, unit, weight and percentage is Courier Prime. Prose and headings never are.

**The Equal Edition Rule.** Arabic is never set smaller than the Latin beside it. It gets more line height (1.7), normal tracking and no capitals.

**The Latin Digits Rule.** The Bench uses Latin digits in both languages, so the page matches the scale. A figure keeps left-to-right order inside an Arabic line.

**The Upright Rule.** Bricolage Grotesque has no italic. Use weight or colour for emphasis. The `font-serif` and `italic` class names left in the code render as the upright grotesque.

## Layout

An 8 px base with five steps: 8, 16, 24, 40, 64. Public sections breathe at 40 px on phones and 64 px from 1024 px. Cards hold 20 px of padding, 24 px from 640 px.

Breakpoints are 640, 768, 1024 and 1280 px. The public header folds into a menu under 1200 px. Signed-in pages use a fixed bottom bar with five places on phones and one framed menu row from 768 px.

The Bench is a working sheet: saved formulas in a narrow rail, inputs in the middle, the receipt at the end. On phones it becomes one column and the result stays pinned above the bottom bar. The home page leads with a full-width kitchen photograph with a working Bench card on it, then alternates photo chapters with quiet enamel sections. The seven rooms run in one sideways strip of photo tiles, where the Bench and the Journal are the widest.

All spacing, borders and alignment use logical properties, so Arabic mirrors without a second stylesheet. No page scrolls sideways at 320 px.

### Named Rules

**The Weight First Rule.** On the Bench, bottle, strength and result are reachable on the first phone screen. Anything else waits below or behind "Add details".

**The Action in Place Rule.** While someone is pouring, Next and Back stay at the bottom of the screen and the heading stays put.

## Elevation & Depth

Depth comes first from stacked tones (enamel, raised enamel, white) and 1 px edges. The shared Card (`kx/Card`) adds a soft shadow, like a sheet of paper on a table. Receipts, bands, tiles and form panels lie flat. A faint paper grain sits on app cards and never on the scale's reading.

### Shadow Vocabulary

- **Paper on a table** (`0 1px 0` ink at 6 %, `0 2px 4px` ink at 8 %, `0 14px 30px -10px` ink at 22 %): the shared Card.
- **Menu lift** (`0 8px 24px rgba(35, 32, 32, 0.12)`): drop-down menus over the page.
- **On a photograph** (`0 24px 60px rgb(0 0 0 / 0.35)`): a card that sits on a full-width picture.
- **Printed offset** (`8px 8px 0 #EDE7DB`): the shared recipe card, light edition only. The dark edition has none.
- **Phone card** (`0 1px 2px rgb(0 0 0 / 0.04)`): cards in the app on phones.

On phones the app header and bottom bar are frosted (the page colour at 90 %, 20 px blur), so content is felt passing under them. Dialogs dim the page with `rgb(0 0 0 / 0.45)`.

### Named Rules

**The Flat Receipt Rule.** A receipt never has a shadow. Its dashes and its top bar are enough to lift it off the page.

## Shapes

Shape tells the person what a thing is.

- **Square** (0): receipts, recipe cards, tables, and the joined size and strength cells on the home card. This is paper.
- **Soft** (8px): text fields, steppers and toasts.
- **Card** (14px): cards, room tiles, photographs, panels, notices and dialogs.
- **Pill** (9999px): buttons, chips, strength choices and navigation.

Receipts use 1 px dashed edges and rules under a 3 px solid cobalt bar (mustard in the dark edition). Empty states use a dashed edge with a 14 px corner. Icons are drawn in one line weight that adjusts to their size, with one accent fill.

On phones the app takes its corners from the device: the shared `Button` softens from a pill to 14 px, and dialogs rise from the bottom edge with an 18 px top corner and a grab handle.

The logo is the Arabic kaf (ك) holding a small Latin k on a level. The level is the strength: its height is the percentage times 50 units in the 120 by 100 grid. The brand mark sits at 20 %, and no mark goes above 30 %. Leave clear space of two stroke widths. Use the small cut from 16 to 48 px and the master from 49 px, always from the files in `brand/logo/`.

### Named Rules

**The Paper or Print Rule.** Square and dashed means a record of weights. Round means something to press. Never put a pill's corner on a receipt or a receipt's dashes on a button.

## Components

Sturdy and plain, sized for a wet hand at a kitchen counter. Every target is at least 44 px. Focus is always a 2 px ring in cobalt (mustard in the dark edition), 2 px away from the edge. A press moves a control down 1 px and shrinks it slightly (0.985).

### Buttons

- **Shape:** full pill (9999px), 48 px high; 52 px for the main action of a page.
- **Primary:** white on tomato, 14 px semibold, 20 px side padding (24 px on the large size). Hover goes to deep tomato.
- **Secondary:** clear ground with a 1 px ink edge. Hover fills with sand.
- **Ghost and danger:** ghost is the secondary without its edge. Danger is deep tomato text and edge on a clear ground.
- **Disabled:** sand with muted ink text, never a faded primary. Say what is missing beside it.
- **Public header action:** 48 px, 15 px extra bold, white on tomato. In the dark edition it is ink on mustard.

### Chips

- **Unselected:** white ground, hairline edge, ink text, 44 px high.
- **Selected:** white on tomato with a cobalt edge (mustard in the dark edition). The arrow keys move between choices in a group.
- **Outlined:** sand ground with a cobalt edge and semibold text. Use it when a tomato button is already on the same row.
- **Strength choice:** the name over its range in Courier, for the four handbook strengths. The selected one has a thin ring inside its edge.

### Cards and Receipts

- **Card:** raised enamel, hairline edge, 14 px corners, the soft paper shadow, 20 px padding (24 px from 640 px). It may carry a number such as "No. 015" in Courier.
- **Receipt:** raised enamel, square, dashed edge, 3 px cobalt top bar, 24 px padding. Rows are a label at the start and a Courier figure at the end, split by dashed rules.
- **Room tile:** a kitchen photograph filling a 14 px card at least 420 px high, with a scrim rising from the foot. A mustard group label, the room's name in both languages and one line sit on it in enamel.

### Inputs / Fields

- **Style:** white ground, 1 px muted-ink edge, 8 px corners, 48 px high, with a visible 14 px semibold label above.
- **Focus:** the shared 2 px ring.
- **Error:** the edge takes deep tomato and a sentence under the field says what to change. Hints sit in the same place.
- **Stepper:** minus, figure, plus in one 64 px bar (48 px compact). The figure is Courier and can be typed.

### Navigation

- **Public header:** a pill-shaped rail holding the links at 15 px bold. The current page and the hovered link are ink pills, and a 24 px by 3 px level grows under the hovered word.
- **App, phones:** a frosted bar at the foot with an icon and a short word for each place. The current room takes the accent colour, with a 3 px rule that slides to it.
- **App, wide screens:** one framed row. The current room is a cobalt pill with enamel text.
- **Room header:** the room's numeral and name in both languages, a headline, then a hairline rule that starts with a 40 px by 3 px cobalt mark.

### Notices

A 14 px panel with a 4 px bar on its starting edge. The flammability warning carries a drawn flame and cannot be dismissed. Errors say what happened and offer Try again.

### The Scale Reading

The signature component. A small square receipt that shows what the scale should say: a stable dot, the unit in a box, then each material with its weight in large Courier figures. It stays enamel with ink figures in both themes, like the paper it stands for. The meter fills in cobalt and turns tomato when the pour goes over. New digits print in place, one step at a time. They never count up.

### Motion

Movement explains a change and then stops. The steps are 150 ms for feedback, 250 ms for panels and 600 ms for the level filling, on one ease-out curve with no overshoot. The logo lands like a stamp (108 % to 100 % in 120 ms). Things leave faster than they arrive. With reduced motion every element appears in its final state. The full grammar is in `docs/redesign/motion/GRAMMAR.md`.

## Do's and Don'ts

### Do:

- **Do** set every number, unit and percentage in Courier Prime.
- **Do** keep small text on tomato white (#FFFFFF, 4.51:1).
- **Do** keep one tomato main action in view, and use the outlined chip for choices beside it.
- **Do** put weights on a square receipt with dashed rules, and everything else on a 14 px card.
- **Do** build the Arabic layout at the same time, with logical properties, line height 1.7 and Arabic at least as large as the Latin.
- **Do** give every control a 44 px target and the 2 px focus ring.
- **Do** use photographs of real kitchen tables in daylight, hands mid-pour, with the scale in frame.
- **Do** say a state in words as well as colour: Resting, Ready, Set aside.

### Don't:

- **Don't** write hex values in components. Use `--c-*` and `--k-*`.
- **Don't** use ready green (#4C7A4F) as a general success colour. It belongs to resting.
- **Don't** use hairline (#DDD4C2) as the only edge of a field. Fields take muted ink (#5F5852).
- **Don't** put a shadow on a receipt.
- **Don't** count numbers up, or let anything bounce, spin or sparkle.
- **Don't** use stock bottles, lab glass, dark luxury still lifes or botanical clip-art.
- **Don't** redraw the logo or fill its level above 30 %. Use the reversed file on cobalt and ink.
- **Don't** set Arabic smaller than Latin, in capitals or with letter spacing.
- **Don't** ask for italics. The typeface has none.
