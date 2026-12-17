import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { navCommitted, startNav, takeViaTransition } from "./nav.js";

let transitions;
let attrs;

beforeEach(() => {
  transitions = [];
  attrs = new Map([["data-motion", ""]]);
  vi.stubGlobal("window", Object.assign(new EventTarget(), { __motion: { low: false } }));
  vi.stubGlobal("document", {
    documentElement: {
      hasAttribute: key => attrs.has(key),
      getAttribute: key => attrs.get(key) ?? null,
      setAttribute: (key, value) => attrs.set(key, value),
      removeAttribute: key => attrs.delete(key),
    },
    startViewTransition(update) {
      const t = { update, skipTransition: vi.fn() };
      t.finished = new Promise(resolve => { t.finish = resolve; });
      transitions.push(t);
      return t;
    },
  });
});

afterEach(() => {
  window.dispatchEvent(new Event("mo-env"));
  vi.unstubAllGlobals();
});

it("ignores a late callback and cleanup from a superseded navigation", async () => {
  const stale = vi.fn();
  startNav(stale, { direction: "forward" });
  const latest = vi.fn();
  startNav(latest, { direction: "back" });
  const [first, second] = transitions;
  expect(first.skipTransition).toHaveBeenCalledOnce();
  const committed = second.update();
  await first.update();
  first.finish();
  await first.finished;
  expect(stale).not.toHaveBeenCalled();
  expect(latest).toHaveBeenCalledOnce();
  expect(attrs.get("data-mo-nav")).toBe("back");
  expect(takeViaTransition()).toBe(true);
  navCommitted();
  await committed;
  second.finish();
  await second.finished;
  expect(attrs.has("data-mo-vt")).toBe(false);
});

it("keeps navigation when the device preference changes before capture", async () => {
  const go = vi.fn();
  startNav(go);
  window.dispatchEvent(new Event("mo-env"));
  await transitions[0].update();
  expect(go).toHaveBeenCalledOnce();
  expect(attrs.has("data-mo-nav")).toBe(false);
  expect(takeViaTransition()).toBe(false);
});
