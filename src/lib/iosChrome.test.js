import { describe, expect, it } from "vitest";
import { withViewportFit } from "./iosChrome";
import { FLAGS, flagOn } from "./flags";

describe("withViewportFit", () => {
  it("adds viewport-fit=cover once and keeps the rest", () => {
    expect(withViewportFit("width=device-width, initial-scale=1.0")).toBe("width=device-width, initial-scale=1.0, viewport-fit=cover");
    expect(withViewportFit("width=device-width, viewport-fit=contain")).toBe("width=device-width, viewport-fit=cover");
    expect(withViewportFit(withViewportFit("width=device-width"))).toBe("width=device-width, viewport-fit=cover");
    expect(withViewportFit(null)).toBe("viewport-fit=cover");
  });
});

describe("the iosui flag", () => {
  it("is known, and off unless switched on", () => {
    expect(FLAGS).toContain("iosui");
    expect(flagOn("iosui", { env: {}, storage: null })).toBe(false);
    expect(flagOn("iosui", { env: { VITE_FLAG_IOSUI: "1" }, storage: null })).toBe(true);
  });
});
