import { describe, expect, it } from "vitest";
import { strengthMarkGeometry, strengthMarkSvg } from "./strengthMark.js";

describe("Kyphira strength mark", () => {
  it.each([[15, 7.5], [20, 10], [25, 12.5], [30, 15]])("renders %i%% at %s SVG units", (strength, height) => {
    expect(strengthMarkGeometry(strength).level).toBe(height);
  });

  it("defaults to 20% and caps the mark at 30%", () => {
    expect(strengthMarkGeometry().percent).toBe(20);
    expect(strengthMarkGeometry(null).percent).toBe(20);
    expect(strengthMarkGeometry("arbitrary").percent).toBe(20);
    expect(strengthMarkGeometry("35").percent).toBe(30);
    expect(strengthMarkGeometry(-1).percent).toBe(0);
  });

  it("uses the supplied heavy cut through 48px and the master from 49px", () => {
    expect(strengthMarkGeometry(20, 48).shape.stroke).toBe(16);
    expect(strengthMarkGeometry(20, 49).shape.stroke).toBe(10);
    expect(strengthMarkSvg(25, 72)).toContain('transform="translate(0 -12.5)"');
  });
});
