import { describe as group, it, expect } from "vitest";
import { describe, splitName } from "./fragranceStyle";
import { createTranslator } from "../i18n/core";
import en from "../i18n/messages/en";
import ar from "../i18n/messages/ar";

const catalogs = { en, ar };

// The English paragraph before it became translatable, kept as the reference.
function oldDescribe(p) {
  const listText = (items) => {
    const xs = (items || []).filter(Boolean);
    if (xs.length <= 1) return xs.join("");
    return `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
  };
  const GENDER = { women: "for women", men: "for men", unisex: "for women and men" };
  const { brand, title } = splitName(p);
  const parts = [];
  const fam = p?.olfactory_family;
  const gender = GENDER[p?.gender];
  const article = fam && /^[aeiou]/i.test(fam) ? "an" : "a";
  if (brand && (fam || gender)) parts.push(`${title} by ${brand} is ${fam ? `${article} ${fam} ` : "a "}fragrance${gender ? ` ${gender}` : ""}.`);
  if (p?.year) parts.push(`${title} was launched in ${p.year}.`);
  const noses = p?.perfumers || [];
  if (noses.length === 1) parts.push(`The nose behind this fragrance is ${noses[0]}.`);
  if (noses.length > 1) parts.push(`The noses behind this fragrance are ${listText(noses)}.`);
  const levels = [["Top notes", p?.top_notes], ["middle notes", p?.middle_notes], ["base notes", p?.base_notes]].filter(([, xs]) => xs && xs.length);
  if (levels.length === 3) parts.push(levels.map(([l, xs]) => `${l} ${xs.length > 1 ? "are" : "is"} ${listText(xs)}`).join("; ") + ".");
  else if (levels.length > 0) parts.push(`Notes include ${listText(levels.flatMap(([, xs]) => xs).slice(0, 12))}.`);
  return parts.join(" ");
}

const fixtures = [
  { name: "Dior Sauvage", brand: "Dior", olfactory_family: "Aromatic Fougere", gender: "men", year: 2015, perfumers: ["François Demachy"],
    top_notes: ["Calabrian bergamot", "Pepper"], middle_notes: ["Sichuan Pepper", "Lavender", "Pink Pepper"], base_notes: ["Ambroxan"] },
  { name: "Maison Francis Kurkdjian Baccarat Rouge 540", brand: "Maison Francis Kurkdjian", olfactory_family: "Amber Floral", gender: "unisex",
    perfumers: ["Francis Kurkdjian", "Someone Else", "A Third"], top_notes: ["Saffron", "Jasmine"] },
  { name: "Plain Name", brand: null, year: 2001 },
  { name: "Creed Aventus", brand: "Creed", gender: "men" },
];

group("describe()", () => {
  it("writes exactly the old English paragraph", () => {
    const t = createTranslator("en", catalogs);
    for (const p of fixtures) expect(describe(p, t, "en")).toBe(oldDescribe(p));
  });

  it("writes Arabic with Arabic list joining and no stray placeholders", () => {
    const text = describe(fixtures[1], createTranslator("ar", catalogs), "ar");
    expect(text).toContain(new Intl.ListFormat("ar", { type: "conjunction" }).format(["Francis Kurkdjian", "Someone Else", "A Third"]));
    expect(text).not.toMatch(/\{\w+\}/);
    expect(text).toContain("للنساء والرجال");
  });
});

import { ACCORD_COLORS, NOTE_CATEGORIES, accordColor, inkOn, mute } from "./fragranceStyle";
import { contrastRatio } from "./contrast.js";

group("accord and note colours", () => {
  it("every accord bar's label passes 4.5:1", () => {
    for (const name of [...Object.keys(ACCORD_COLORS), "unknown accord", "zzz"]) {
      const bg = accordColor(name);
      expect(contrastRatio(bg, inkOn(bg)), name).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("every note category's initial passes 4.5:1", () => {
    for (const [k, c] of Object.entries(NOTE_CATEGORIES)) {
      expect(contrastRatio(c.color, inkOn(c.color)), k).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("inkOn picks the ink with the higher contrast", () => {
    expect(inkOn("#FFFFFF")).toBe("#1A1207");
    expect(inkOn("#000000")).toBe("#F5EEDD");
  });
  it("mute keeps a colour's hue family but lowers its saturation", () => {
    const sat = (hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return Math.max(r, g, b) - Math.min(r, g, b);
    };
    expect(sat(mute("#8CC63F"))).toBeLessThan(sat("#8CC63F"));
    expect(mute("#E8216E")).toMatch(/^#[0-9A-F]{6}$/);
  });
});

group("accordsIn", () => {
  it("finds the accords a question names, in its order, longest first", async () => {
    const { accordsIn } = await import("./fragranceStyle");
    expect(accordsIn("Something smoky with vanilla and white floral, not citrus.")).toEqual(["smoky", "vanilla", "white floral", "citrus"]);
    expect(accordsIn("white floral")).toEqual(["white floral"]);
    expect(accordsIn("woody woody amber", 1)).toEqual(["woody"]);
    expect(accordsIn("عطر خشبي دافئ")).toEqual([]);
    expect(accordsIn("")).toEqual([]);
  });
});
