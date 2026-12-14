import { describe, expect, it } from "vitest";
import { COLORS, PALETTES, cssVar } from "./theme.js";
import { contrastRatio } from "./contrast.js";

const ratio = contrastRatio;

describe("theme", () => {
  it("both palettes define the same colour keys", () => {
    expect(Object.keys(PALETTES.dark).sort()).toEqual(Object.keys(PALETTES.light).sort());
  });

  it("COLORS point at CSS variables", () => {
    expect(cssVar("inkSoft")).toBe("--c-ink-soft");
    expect(COLORS.paper).toBe("var(--c-paper)");
  });

  for (const [name, p] of Object.entries(PALETTES)) {
    it(`${name}: text ≥4.5:1, form borders ≥3:1 on every ground`, () => {
      for (const ground of [p.paper, p.card, p.sand]) {
        for (const text of [p.ink, p.inkSoft, p.dim, p.actionText, p.forest, p.brass, p.danger, p.ember, p.resinText, p.myrrhText, p.verdigrisText]) expect(ratio(text, ground)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(p.field, ground)).toBeGreaterThanOrEqual(3);
      }
      expect(ratio(p.onAmber, p.amber)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(p.onAmber, p.actionHover)).toBeGreaterThanOrEqual(4.5);
      // Focus rings are non-text: ≥3:1 against every ground (WCAG 1.4.11).
      for (const ground of [p.paper, p.card, p.sand]) expect(ratio(p.focus, ground)).toBeGreaterThanOrEqual(3);
      expect(ratio(p.onInk, p.inkBand)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(p.danger, p.dangerBg)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe("motion tokens (Kyphira board)", async () => {
  const { MOTION } = await import("./theme.js");
  it("uses the board's durations and two eases", () => {
    expect([MOTION.fast, MOTION.base, MOTION.slow]).toEqual([150, 250, 600]);
    expect(MOTION.ambient).toBeGreaterThanOrEqual(2000);
    expect(MOTION.easeOut).toBe("cubic-bezier(.22,1,.36,1)");
    expect(MOTION.easeInOut).toBe("cubic-bezier(.65,0,.35,1)");
  });
});

// Board 06: three brand pairs fall short of 4.5:1, so they may carry large
// text only (WCAG 1.4.3: 24 px, or 18.66 px bold). Small labels on tomato are
// white, on cobalt enamel, on mustard ink; nothing small sits on ready.
describe("brand grounds (board 06)", async () => {
  const { INKS } = await import("../brand-tokens.js");
  const LARGE_ONLY = [
    ["enamel", "tomato", 4.0],
    ["mustard", "cobalt", 4.18],
    ["enamel", "ready", 4.43],
  ];
  for (const [text, ground, measured] of LARGE_ONLY) {
    it(`${text} on ${ground} is ${measured}:1: large text only`, () => {
      const r = ratio(INKS[text], INKS[ground]);
      expect(r).toBeCloseTo(measured, 2);
      expect(r).toBeLessThan(4.5);
      expect(r).toBeGreaterThanOrEqual(3);
    });
  }

  it("the small-text pairs the palette does use pass 4.5:1", () => {
    for (const p of [PALETTES.light, PALETTES.dark]) {
      expect(p.onAmber).not.toBe(INKS.enamel); // enamel on tomato is large-only
      expect(ratio(p.onAmber, INKS.tomato)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(INKS.enamel, INKS.cobalt)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(INKS.ink, INKS.mustard)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("the selected look (choice)", () => {
  it("reads as selected without colour: fill or edge is 3:1 against an unselected choice", () => {
    for (const p of [PALETTES.light, PALETTES.dark]) {
      expect(Math.max(ratio(p.amber, p.cardHi), ratio(p.actionText, p.cardHi))).toBeGreaterThanOrEqual(3);
    }
  });

  it("its edge is at least 3:1 against every surface it sits on, in both editions (WCAG 1.4.11)", () => {
    for (const p of [PALETTES.light, PALETTES.dark]) {
      for (const bg of [p.paper, p.card, p.cardHi, p.sand]) expect(ratio(p.actionText, bg)).toBeGreaterThanOrEqual(3);
    }
  });
  it("its text is at least 4.5:1 on the fill", () => {
    for (const p of [PALETTES.light, PALETTES.dark]) expect(ratio(p.onAmber, p.amber)).toBeGreaterThanOrEqual(4.5);
  });
});
