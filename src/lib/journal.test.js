import { describe, it, expect } from "vitest";
import { restWindow, addDays } from "./calc";
import { FAMILIES } from "./formulation";
import { dueNow, notesDue, todayFor, restingBatch, suggestedRestDays, shareOf, restTimeline, nextReady, readyMomentDue, markReadySeen, setAside, isReady } from "./journal";

const made = new Date(2026, 8, 1, 10, 0);
const batch = (extra = {}) => ({ id: "b1", tier: "woody", created_at: made.toISOString(), blend_date: "2026-09-01", ...extra });
const day = (n) => new Date(made.getTime() + n * 86400000 + 3600000);

describe("journal (app glue)", () => {
  it("reads the family's rest range and the batch's start", () => {
    expect(restingBatch(batch())).toEqual({ id: "b1", startedAt: made, rest: [90, 90] });
    expect(restingBatch(batch({ tier: "unknown" })).rest).toBeNull();
  });
  it("lists due check-ins with their batch, minus the answered ones", () => {
    expect(dueNow([batch()], day(91))).toEqual([{ batchId: "b1", scheduledDay: 90, day: 91, batch: batch() }]);
    const answered = batch({ batch_checkins: [{ id: "c", day: 90, scheduled_day: 90, rating: 4 }] });
    expect(dueNow([answered], day(91))).toEqual([]);
  });
  it("today's rest day, 0 without a start", () => {
    expect(todayFor(batch(), day(5))).toBe(5);
    expect(todayFor({ id: "x" }, day(5))).toBe(0);
  });
});

describe("sharing helpers", () => {
  it("suggests the peak day, else the latest check-in, else the family's rest end", () => {
    const rated = batch({ batch_checkins: [{ id: "a", day: 1, rating: 2 }, { id: "b", day: 24, rating: 5 }, { id: "c", day: 30, rating: 4 }] });
    expect(suggestedRestDays(rated)).toBe(24);
    expect(suggestedRestDays(batch({ batch_checkins: [{ id: "a", day: 9, note: "x" }, { id: "s", day: 21, skipped: true }] }))).toBe(9);
    expect(suggestedRestDays(batch())).toBe(90);
    expect(suggestedRestDays(batch({ tier: "unknown" }))).toBeNull();
  });
  it("reads the share state as an object or a one-item list", () => {
    expect(shareOf(batch())).toBeNull();
    expect(shareOf(batch({ shared_recipes: { slug: "x" } }))).toEqual({ slug: "x" });
    expect(shareOf(batch({ shared_recipes: [{ slug: "y" }] }))).toEqual({ slug: "y" });
    expect(shareOf(batch({ shared_recipes: [] }))).toBeNull();
  });
});

describe("restTimeline", () => {
  const made = "2026-10-01T10:00:00Z";
  const batch = { id: "b", tier: "woody", created_at: made, blend_date: "2026-10-01", batch_checkins: [{ day: 1 }, { day: 3, skipped: true }] };
  it("places today among at least 30 bars, with check-in days marked", () => {
    const tl = restTimeline(batch, new Date("2026-10-05T12:00:00Z"));
    expect(tl.day).toBe(4);
    expect(tl.bars.length).toBeGreaterThanOrEqual(30);
    expect(tl.bars[3].state).toBe("past");
    expect(tl.bars[4].state).toBe("today");
    expect(tl.bars[5].state).toBe("future");
    expect(tl.bars[1].checkIn).toBe(true);
    expect(tl.bars[3].checkIn).toBe(false);
    expect(tl.ready).toBe(false);
  });
  it("is ready once the family's full rest has passed", () => {
    const tl = restTimeline(batch, new Date("2026-12-30T12:00:00Z"));
    expect(tl.ready).toBe(true);
    expect(tl.bars.length).toBe(tl.day + 1);
  });
  it("has nothing to show without a start", () => {
    expect(restTimeline({ tier: "woody" })).toBeNull();
  });
});

describe("nextReady", () => {
  it("names the batch closest to the end of its rest", () => {
    const fresh = batch({ id: "fresh", tier: "fresh", created_at: day(5).toISOString() });
    const woody = batch({ id: "woody" });
    const r = nextReady([woody, fresh], day(20));
    expect(r.batch.id).toBe("woody");
    expect(r).toMatchObject({ day: 20, target: 90, left: 70 });
  });
  it("is null when every batch is ready or has no rest to count to", () => {
    expect(nextReady([batch()], day(90))).toBeNull();
    expect(nextReady([batch({ tier: "unknown" })], day(3))).toBeNull();
    expect(nextReady([], day(3))).toBeNull();
  });
});

describe("one ready date everywhere", () => {
  it("Journal, Bench line and order queue give the same ready day for every family", () => {
    for (const tier of Object.keys(FAMILIES)) {
      const b = batch({ tier });
      const tl = restTimeline(b, day(10));
      const w = restWindow(tier, "2026-09-01");
      // Fully rested is 90 days for every family, in the Journal and in the queue.
      expect(tl.target).toBe(w.maxDays);
      expect(w.fullyRested).toBe(addDays("2026-09-01", tl.target));
      // Only Aromatic Fougère has a shorter recommended rest (28 days): the queue's
      // "ready from" is that date, the Journal's ready mark stays at the full rest.
      if (tier === "fougere") expect(w.minDays).toBe(28);
      else expect(w.readyFrom).toBe(addDays("2026-09-01", tl.target));
    }
  });
});

describe("nav badge counts the room's needs-a-note", () => {
  it("one per batch whose reached milestone has no note", () => {
    const noted = batch({ id: "b2", batch_checkins: [{ id: "n", day: 8, scheduled_day: 7, note: "x" }] });
    expect(notesDue([batch(), noted], day(8))).toBe(1); // b1: Week 1 reached, no note; b2: noted
    expect(notesDue([batch(), noted], day(31))).toBe(2); // Month 1 owes a note on both
    expect(notesDue([{ id: "x" }], day(8))).toBe(0); // no start time
  });
  it("counts a milestone for its first 7 days only (owner, 2026-11-20)", () => {
    expect(notesDue([batch()], day(36))).toBe(1); // Month 1 opened 6 days ago
    expect(notesDue([batch()], day(37))).toBe(0); // 7 days: quietly missed
    expect(notesDue([batch()], day(96))).toBe(1); // Month 3 opens a new week
    expect(notesDue([batch()], day(200))).toBe(0); // and never counts forever
  });
  it("follows the room's milestones, not the older family schedule", () => {
    const noted = batch({ batch_checkins: [{ id: "n", day: 8, scheduled_day: 7, note: "x" }] });
    expect(notesDue([noted], day(8))).toBe(0); // Week 1 is noted
    expect(dueNow([noted], day(8))).toHaveLength(1); // the older schedule still asks for its day 1
  });
});

describe("Ready day (motion M4)", () => {
  it("plays once per batch, only when it is ready", () => {
    expect(readyMomentDue([], "a", true)).toBe(true);
    expect(readyMomentDue(["a"], "a", true)).toBe(false);
    expect(readyMomentDue([], "a", false)).toBe(false);
    expect(readyMomentDue(null, "a", true)).toBe(true);
    expect(readyMomentDue([], "", true)).toBe(false);
  });
  it("keeps each batch once, newest last, and at most the newest 200", () => {
    expect(markReadySeen(["a", "b"], "a")).toEqual(["b", "a"]);
    expect(markReadySeen("junk", "a")).toEqual(["a"]);
    expect(markReadySeen([1, "b"], "c")).toEqual(["b", "c"]);
    const many = Array.from({ length: 200 }, (_, i) => `x${i}`);
    const next = markReadySeen(many, "new");
    expect(next).toHaveLength(200);
    expect(next[0]).toBe("x1");
    expect(next.at(-1)).toBe("new");
  });
});

describe("batch states (0046)", () => {
  it("a batch marked ready reads ready before day 90; days alone still make it ready", () => {
    expect(isReady(batch({ state: "ready" }), false)).toBe(true);
    expect(isReady(batch(), true)).toBe(true);
    expect(isReady(batch(), false)).toBe(false);
    expect(isReady(batch({ state: "set_aside" }), false)).toBe(false);
  });
  it("a batch set aside asks for no notes and leaves the resting line; a ready one leaves the line only", () => {
    // Week 1 opened at day 7, unnoted: due on day 8.
    expect(notesDue([batch()], day(8))).toBe(1);
    expect(notesDue([batch({ state: "set_aside" })], day(8))).toBe(0);
    expect(notesDue([batch({ state: "ready" })], day(8))).toBe(1);
    expect(setAside(batch({ state: "set_aside" }))).toBe(true);
    expect(nextReady([batch({ state: "ready" })], day(20))).toBeNull();
    expect(nextReady([batch({ state: "set_aside" })], day(20))).toBeNull();
    expect(nextReady([batch({ state: "resting" })], day(20))).toMatchObject({ left: 70 });
  });
});
