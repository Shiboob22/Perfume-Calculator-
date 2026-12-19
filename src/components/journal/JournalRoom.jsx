import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { Link, startNav, useFlip, useNavigate } from "../../motion";
import { COLORS } from "../../lib/theme";
import { useI18n } from "../../i18n/I18nProvider";
import { listBatches, listRecipes } from "../../lib/fragranceApi";
import { recipeLabel, versionIndex } from "../../lib/recipes";
import { batchInsights } from "../../lib/aiApi";
import { errorText } from "../../i18n/errorText";
import { refusedBatches, dismissRefused } from "../../lib/outbox";
import { loadFailure, recall, remember } from "../../lib/lastLoaded";
import { toggleRemind, setBatchState } from "../../lib/benchApi";
import { saveNote, TAGS } from "../../lib/journalNotes";
import { LASTS } from "../../lib/noteTags";
import { useEntitlements } from "../../lib/useEntitlements";
import { can, journalOpen } from "../../lib/entitlements";
import { batchStartedAt } from "../../lib/batchTiming";
import { notesDue, todayFor, JOURNAL_CHANGED, READY_SEEN_KEY, readyMomentDue, markReadySeen, isReady, setAside } from "../../lib/journal";
import { makeAgainHref } from "../../lib/oilHistory";
import { useProfile } from "../../lib/useProfile";
import { flagOn } from "../../lib/flags";
import { useMinWidth } from "../../lib/useMinWidth";
import { listOrders } from "../../lib/ordersApi";
import { TIER_COLORS, TIERS } from "../../lib/tiers";
import { UNIT_LABELS } from "../../lib/calcPrefill";
import {
  MILESTONES, DOT_GLYPH, notesByMilestone, milestoneDots, milestoneIndex, restProgress, trackPosition, isFresh, tierFor, fmt2,
  JOURNAL_SORTS, journalSort, journalSortKey, journalSortDir, needsNote, oilKey,
} from "../../lib/calc";
import { useStartTrial } from "../plan/Upgrade";
import { IconBell } from "../icons";
import Chip from "../kx/Chip";
import Button from "../kx/Button";
import ErrorState from "../kx/ErrorState";
import { Photo } from "../../site/Imagery";
import RoomHeader, { OtherRoomName } from "../kx/RoomHeader";
import { onChoiceKeys } from "../kx/choiceKeys";
import { inlineLink } from "../kx/links";
import { useSceneCtx } from "../../motion/gsap/index.js";
import { noteSaved } from "./scene.js";
import EmptyFlacon from "../kx/EmptyFlacon";
import ListSkeleton from "../kx/ListSkeleton";
import WaitlistButton from "../WaitlistButton";
import TodayStrip from "./TodayStrip";
import JournalPatterns from "./JournalPatterns";
import ResearchNotes from "./ResearchNotes";
import MaturationCurve from "./MaturationCurve";
import OilOverlay from "./OilOverlay";
import BatchCompare from "./BatchCompare";
import BatchRecord from "./BatchRecord";
import PushToggle from "./PushToggle";
import SaveState from "../kx/SaveState";
import RatingRow from "../kx/RatingRow";
import RatingMark from "../kx/RatingMark";
import { play } from "../../lib/sound";

// The note editor's status, in the shared save-state language (kx/SaveState).
const SAVE_STATE = { saved: "saved", queued: "queued", error: "failed", empty: "failed" };
const SAVE_TEXT = { saved: "journal.page.saved", queued: "journal.page.savedOffline", error: "journal.page.saveFailed", empty: "journal.page.needSomething" };

// The Journal room (Bench SaaS Phase 5, prototype Journal.dc.html): every
// logged batch rests 90 days and is noted at five milestones. Built on the
// existing resting journal, not beside it: the batches and their notes are
// the same /api/batches rows and batch_checkins (a milestone note is a
// check-in for that milestone's day, with tags); lib/calc/restTracker.ts
// decides which note is which milestone's. Free sees its newest 3 batches
// (journal_window, the same rule the API applies to notes), Pro all of them.
// The room is every batch's one home: the record (edit, share, delete), its
// notes and check-ins, the set's cost and the Pro insights all live here
// since the Batch history page was retired (2026-12-13).

const DAY_MS = 24 * 60 * 60 * 1000;

const SORT_KEY = "kyphira.journalSort";
const DIR_KEY = "kyphira.journalSortDir";
const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key, v) => { try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, v); } catch { /* private window */ } };

function SwapIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5" />
    </svg>
  );
}

const noOf = (b) => String(b.batch_no ?? 0).padStart(3, "0");
const swatchOf = (b) => TIER_COLORS[b.tier] ?? COLORS.dim;

function Lock({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={COLORS.actionText} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="10" rx="1.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

// The Pro card: older batches on Free, or the reminder asked for on Free.
function ProCard({ title, body, t }) {
  const { start, busy, message } = useStartTrial();
  const entitlements = useEntitlements();
  const used = entitlements.trial?.used;
  return (
    <div data-pro-card className="mt-5 p-4 rounded flex flex-col gap-2" style={{ border: `1px solid ${COLORS.amber}`, background: COLORS.card }}>
      <p className="flex items-center gap-2 font-medium"><Lock />{title}</p>
      <p className="text-sm" style={{ color: COLORS.inkSoft }}>{body}</p>
      <button type="button" onClick={start} disabled={busy || used}
        className="kx-primary self-start min-h-[44px] px-4 text-sm font-medium rounded">
        {used ? t("plan.trial.used") : busy ? t("upgrade.starting") : t("plan.trial.start")}
      </button>
      <p role="status" className="text-xs empty:hidden" style={{ color: COLORS.inkSoft }}>{message}</p>
    </div>
  );
}

export default function JournalRoom() {
  const { t, locale } = useI18n();
  const entitlements = useEntitlements();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [batches, setBatches] = useState(null); // null = loading
  // A failed load says why ("offline" | "failed"); with a list from earlier in
  // this visit the page shows that one and says it is not fresh (audit M5).
  const [loadError, setLoadError] = useState(null);
  const [stale, setStale] = useState(null);
  const [now] = useState(() => new Date());
  const listRef = useRef(null);
  // The set's own figures and Pro insights, and the batches the server refused
  // when they were logged offline: all of it lived on the Batch history page
  // until it was retired (2026-12-13).
  const [insights, setInsights] = useState("");
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState("");
  const [refused, setRefused] = useState(() => refusedBatches());
  const [recipeNames, setRecipeNames] = useState(() => new Map());

  const load = useCallback(() => {
    setLoadError(null);
    listBatches(100)
      .then((list) => { setBatches(list); setStale(null); })
      .catch(() => {
        const why = loadFailure();
        const earlier = recall("journal");
        if (earlier) { setBatches((cur) => cur ?? earlier); setStale(why); } else setLoadError(why);
      });
  }, []);
  useEffect(load, [load]);
  // The rest figure is often the page's first Courier text: fetch the face while the list loads, so it does not swap in after (CLS).
  useEffect(() => { document.fonts?.load('400 1em "Courier Prime"').catch(() => {}); }, []);
  useEffect(() => { if (batches) remember("journal", batches); }, [batches]);
  // Back online: try again by itself.
  useEffect(() => {
    if (!loadError && !stale) return undefined;
    window.addEventListener("online", load);
    return () => window.removeEventListener("online", load);
  }, [loadError, stale, load]);

  const pro = can(entitlements, "fullJournal");
  const capped = entitlements.loaded && !can(entitlements, "batches.unlimited") && entitlements.batchCap != null;

  // Sellers (Pro, the orders flag): bottles promised to buyers per batch, from the order queue.
  const { profile } = useProfile();
  const sellerLine = flagOn("orders") && Boolean(profile?.sells) && entitlements.loaded && can(entitlements, "orders");
  const [promised, setPromised] = useState(() => new Map());
  useEffect(() => {
    if (!sellerLine) return undefined;
    let live = true;
    listOrders().then((rows) => {
      if (!live) return;
      const m = new Map();
      for (const o of rows) if (o.batch_id && ["resting", "ready", "bottled"].includes(o.status)) m.set(o.batch_id, (m.get(o.batch_id) ?? 0) + 1);
      setPromised(m);
    }).catch(() => {});
    return () => { live = false; };
  }, [sellerLine]);
  const all = useMemo(() => [...(batches ?? [])].sort((a, b) => (Number(b.batch_no) || 0) - (Number(a.batch_no) || 0)
    || String(b.created_at ?? "").localeCompare(String(a.created_at ?? ""))), [batches]);
  const open = useMemo(() => journalOpen(entitlements, all), [entitlements, all]);
  const visible = useMemo(() => all.filter((b) => open.has(b.id)), [all, open]);
  const lockedN = all.length - visible.length;
  const totalOilCost = all.reduce((sum, x) => sum + (Number(x.oil_cost) || 0), 0);
  // A note saved anywhere in the room refreshes the patterns card.
  const noteCount = all.reduce((n, x) => n + (x.batch_checkins?.length ?? 0), 0);
  // The recipe a batch was made from (its version's name), for its record.
  const madeFrom = useMemo(() => [...new Set(all.map((x) => x.recipe_version_id).filter(Boolean))].join(), [all]);
  useEffect(() => {
    if (!madeFrom) return undefined;
    let live = true;
    listRecipes().then((r) => { if (live) setRecipeNames(versionIndex(r)); }).catch(() => {});
    return () => { live = false; };
  }, [madeFrom]);
  useEffect(() => {
    const update = () => setRefused(refusedBatches());
    window.addEventListener("sh-outbox-refused", update);
    return () => window.removeEventListener("sh-outbox-refused", update);
  }, []);
  async function showInsights() {
    setInsightsLoading(true); setInsightsError("");
    try { setInsights(await batchInsights()); }
    catch (e) { setInsightsError(errorText(t, e, "chat.unreachable")); }
    finally { setInsightsLoading(false); }
  }

  // One list in the chosen order (URL, then this device, then "needs a note").
  // Each sort but "needs a note" runs either way (?dir=asc|desc); a new
  // sort starts in its own default direction.
  const sort = journalSortKey(params.get("sort") ?? stored(SORT_KEY));
  const dir = journalSortDir(sort, params.get("dir") ?? stored(DIR_KEY));
  const sorted = useMemo(() => journalSort(visible.map((x) => ({
    b: x, day: todayFor(x, now), no: Number(x.batch_no) || 0, ml: Number(x.total_ml),
    start: batchStartedAt(x)?.getTime() ?? NaN, checkins: x.batch_checkins,
  })), sort, dir).map((r) => r.b).sort((a, z) => (sort === "note" ? Number(setAside(a)) - Number(setAside(z)) : 0)), [visible, sort, dir, now]);
  useFlip(listRef, sorted.map((x) => x.id).join(","));
  const pickSort = (k) => {
    store(SORT_KEY, k);
    store(DIR_KEY, null);
    setParams((p) => { const q = new URLSearchParams(p); q.set("sort", k); q.delete("dir"); return q; }, { replace: true });
  };
  const flipDir = () => {
    const next = dir === "asc" ? "desc" : "asc";
    store(SORT_KEY, sort);
    store(DIR_KEY, next);
    setParams((p) => { const q = new URLSearchParams(p); q.set("sort", sort); q.set("dir", next); return q; }, { replace: true });
  };

  // The header's "due" badge follows the notes made here.
  useEffect(() => {
    if (!batches) return;
    window.dispatchEvent(new CustomEvent(JOURNAL_CHANGED, { detail: { due: notesDue(visible) } }));
  }, [batches, visible]);

  const view = params.get("view") === "notes" ? "notes" : "batches";
  const pickView = (v) => setParams((p) => { const q = new URLSearchParams(p); q.delete("batch"); if (v === "notes") q.set("view", "notes"); else q.delete("view"); return q; }, { replace: true });
  const selId = view === "notes" ? null : params.get("batch");
  const chosen = visible.find((x) => x.id === selId) ?? null;
  const b = chosen ?? sorted[0] ?? null;
  const [noteRequest, setNoteRequest] = useState(null);
  const dayOf = (x) => todayFor(x, now);
  // Phones (below lg) show the list, or one batch's record on its own screen
  // when a row was picked; wide screens keep both side by side.
  const phoneList = chosen ? "hidden lg:block" : "";
  const phoneRecord = chosen ? "" : "hidden lg:block";
  // Picking a batch carries its name from the row into the detail (motion M2) when both are on screen.
  // From the list it is a new history entry, so the phone's back gesture returns to the list.
  const pick = (id, from) => startNav(() => setParams((p) => { const q = new URLSearchParams(p); q.set("batch", id); return q; },
    chosen ? { replace: true, state: location.state } : { state: { fromList: true } }),
  { share: `batch-${id}`, from });
  const backToList = () => {
    if (location.state?.fromList) navigate(-1);
    else setParams((p) => { const q = new URLSearchParams(p); q.delete("batch"); return q; }, { replace: true });
  };
  // A record opened on a phone starts at its top.
  useEffect(() => {
    if (chosen && typeof window.matchMedia === "function" && !window.matchMedia("(min-width: 1024px)").matches) window.scrollTo(0, 0);
  }, [chosen?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const removeBatch = (id) => {
    setBatches((list) => list.filter((x) => x.id !== id));
    setParams((p) => { const q = new URLSearchParams(p); q.delete("batch"); return q; }, { replace: true });
  };
  const replaceBatch = (next) => setBatches((list) => list.map((x) => (x.id === next.id ? { ...x, ...next } : x)));
  const addNote = (event) => {
    setNoteRequest(b.id);
    if (!chosen) pick(b.id, event.currentTarget);
  };
  const showSummary = view === "batches" && b && !loadError;

  // The room's header, the same whether or not the list loaded (audit M5, M16).
  // A batch open on a phone hides it but keeps the page's h1 for screen readers;
  // `contents` so the hidden header takes no gap in the column.
  const header = (
    <div className={chosen ? "max-lg:contents" : ""}>
      <div className={chosen ? "max-lg:sr-only" : ""}>
        <RoomHeader room="journal" numeral="III" name={t("journal.page.room")} title={t("journal.page.title")} mark={<Photo name="kitchen-journal" ratio="1 / 1" sizes="4rem" className="w-16 shrink-0 rounded-[var(--k-radius-card)]" />} className="k-room-heading !mb-0" />
      </div>
      {view === "batches" && !loadError && (showSummary || batches === null) && (
        <div className={`${phoneList} mt-3 flex min-h-[100px] flex-col items-start gap-2 sm:min-h-12 sm:flex-row sm:items-center sm:gap-4`}>
          {showSummary && <>
            <JournalRestFigure batch={b} day={dayOf(b)} t={t} />
            <Button data-room-primary onClick={addNote} className="shrink-0">{t("journal.page.todayStrip.add")}</Button>
          </>}
        </div>
      )}
      <p className={`${phoneList} mt-2 max-w-[52ch]`} style={{ color: COLORS.inkSoft }}>{t("journal.page.lead")}</p>
      {!loadError && can(entitlements, "reminders") && <div className={`${phoneList} mt-3`}><PushToggle t={t} /></div>}
      {/* Batches or research notes (V2 audit item 3): notes work with no batches too. */}
      <div role="group" aria-label={t("journal.notes.viewLabel")} onKeyDown={onChoiceKeys} className={`${phoneList} mt-4 flex gap-2`}>
        {["batches", "notes"].map((v) => (
          <Chip key={v} variant="outlined" pressed={view === v} onToggle={() => pickView(v)}>{t(`journal.notes.view.${v}`)}</Chip>
        ))}
      </div>
    </div>
  );
  if (view === "notes") {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 sm:pt-10 flex flex-col gap-6 sm:gap-9 min-h-[100svh]">
        {header}
        <ResearchNotes t={t} locale={locale} />
      </div>
    );
  }
  const retry = <button type="button" onClick={load} className="min-h-[44px] underline" style={{ color: COLORS.actionText }}>{t("journal.page.retry")}</button>;

  if (loadError) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 sm:pt-10 flex flex-col gap-6 sm:gap-9 min-h-[100svh]">
        {header}
        <ErrorState offline={loadError === "offline"} text={t("journal.page.loadFailed")} onRetry={load} />
      </div>
    );
  }

  const dateAt = (x, days) => {
    const start = batchStartedAt(x);
    if (!start) return "";
    return new Date(start.getTime() + days * DAY_MS).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", numberingSystem: "latn" });
  };
  // Batches logged before the typed size was kept (No. 1–36) fall back to their volume in mL.
  const unitOf = (u) => (UNIT_LABELS[u] ? t(`units.${u}`) : t("units.ml"));
  const sizeOf = (x) => (x.amount != null ? { size: x.amount, unit: unitOf(x.unit) } : { size: x.total_ml ?? "", unit: unitOf("ml") });
  const metaOf = (x) => t("journal.page.meta", { ...sizeOf(x), pct: x.concentration_pct, tier: tierFor(Number(x.concentration_pct)).name });
  const oilBatches = all.map((x) => ({
    id: x.id, no: Number(x.batch_no) || 0, oil: oilKey(x), pct: Number(x.concentration_pct), checkins: x.batch_checkins, again: makeAgainHref(x),
    name: x.fragrance_name, size: sizeOf(x).size !== "" ? `${sizeOf(x).size} ${sizeOf(x).unit}` : "", poured: dateAt(x, 0), day: dayOf(x),
  }));

  return (
    <div className={`max-w-6xl mx-auto px-4 sm:px-8 ${chosen ? "pt-2" : "pt-6"} sm:pt-10 flex flex-col gap-6 sm:gap-9 min-h-[100svh]`}>
      {header}
      {refused.length > 0 && (
        <div role="alert" data-refused className="p-4 rounded" style={{ border: `1px solid ${COLORS.danger}`, background: COLORS.dangerBg, color: COLORS.ink }}>
          <p className="font-semibold mb-2">{t("batches.refused.title", { count: refused.length })}</p>
          <ul className="space-y-2">
            {refused.map((item) => (
              <li key={item.batch?.id} className="flex items-start justify-between gap-3 text-xs">
                <span>{t("batches.refused.item", {
                  name: item.batch?.fragrance_name || t("bench.untitled"),
                  oil: fmt2(Number(item.batch?.actual_oil_g ?? item.batch?.oil_g)),
                  ethanol: fmt2(Number(item.batch?.actual_ethanol_g ?? item.batch?.ethanol_g)),
                  error: errorText(t, { code: item.code, message: item.error }),
                })}</span>
                <button type="button" onClick={() => setRefused(dismissRefused(item.batch?.id))} className="underline shrink-0 min-h-[44px]" style={{ color: COLORS.inkSoft }}>
                  {t("batches.refused.dismiss")}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {stale && (
        <p role="status" data-stale={stale} className={`${phoneList} flex flex-wrap items-center gap-x-3 text-sm`} style={{ color: COLORS.inkSoft }}>
          <span>{stale === "offline" ? t("app.load.staleOffline") : t("app.load.staleFailed")}</span>{retry}
        </p>
      )}

      {batches === null && <ListSkeleton label={t("app.loading")} rows={5} bar className="max-w-[300px] w-full" />}

      {batches && !visible.length && (
        <div className="kx-settle p-6 rounded" style={{ border: `1px solid ${COLORS.line}` }}>
          <EmptyFlacon className="mb-3" />
          <p>{t("journal.page.empty")}</p>
          <Link to="/bench" className="mt-3 inline-flex min-h-[44px] items-center underline" style={{ color: COLORS.actionText }}>{t("journal.page.emptyAction")}</Link>
        </div>
      )}

      {batches && visible.length > 0 && (
        <div className={phoneList}><TodayStrip items={visible.filter((x) => !setAside(x)).map((x) => ({
          b: x, day: dayOf(x), no: Number(x.batch_no) || 0, start: batchStartedAt(x)?.getTime() ?? NaN, checkins: x.batch_checkins,
        }))} onSaved={(batch, checkin) => setBatches((list) => list.map((x) => (x.id === batch.id
          ? { ...x, batch_checkins: [...(x.batch_checkins ?? []).filter((c) => c.id !== checkin.id), checkin] } : x)))}
        onUndo={(batch, checkinId) => setBatches((list) => list.map((x) => (x.id === batch.id
          ? { ...x, batch_checkins: (x.batch_checkins ?? []).filter((c) => c.id !== checkinId) } : x)))}
        noOf={noOf} locale={locale} t={t} /></div>
      )}

      {batches && all.length > 0 && (
        <div className={`${phoneList} space-y-3`} data-set>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p data-summary className="text-sm" style={{ color: COLORS.inkSoft }}>{t("batches.summary", { count: all.length, cost: fmt2(totalOilCost) })}</p>
            {can(entitlements, "ai.ask") && (
              <button type="button" onClick={showInsights} disabled={insightsLoading}
                className="min-h-[44px] px-4 text-sm rounded border disabled:opacity-50"
                style={{ borderColor: COLORS.ink, color: COLORS.actionText }}>
                {insightsLoading ? t("batches.thinking") : t("batches.insights")}
              </button>
            )}
          </div>
          {capped && (
            <p className="text-xs" style={{ color: all.length >= entitlements.batchCap ? COLORS.danger : COLORS.inkSoft }}>
              {t("plan.usage", { used: all.length, cap: entitlements.batchCap })}
              {all.length >= entitlements.batchCap ? ` ${t("plan.batchCap", { plan: t(`plan.names.${entitlements.plan}`), cap: entitlements.batchCap })}` : ""}
            </p>
          )}
          {capped && all.length >= entitlements.batchCap && <div><WaitlistButton source="batch_cap" /></div>}
          {insightsError && <p role="alert" className="text-sm" style={{ color: COLORS.danger }}>{insightsError}</p>}
          {insights && (
            <div data-insights className="p-4 rounded text-sm whitespace-pre-wrap" style={{ border: `1px solid ${COLORS.line}`, background: COLORS.card, color: COLORS.ink }}>
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="font-semibold">{t("batches.insightsLabel")}</span>
                <button type="button" onClick={() => setInsights("")} className={inlineLink} style={{ color: COLORS.inkSoft }}>{t("batches.hide")}</button>
              </div>
              {insights}
            </div>
          )}
        </div>
      )}

      {b && (
        <>
          <div className="flex flex-wrap gap-6 sm:gap-8 items-start">
            <aside className={`flex-[1_1_100%] lg:flex-[0_0_300px] min-w-0 ${phoneList}`}>
              <h2 id="journal-batches" className="font-serif text-2xl">{t("journal.page.batches")}</h2>
              <div role="group" aria-label={t("journal.page.sort.label")} onKeyDown={onChoiceKeys} className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {JOURNAL_SORTS.map((k) => (
                  <Chip key={k} variant="outlined" pressed={sort === k} onToggle={() => pickSort(k)} className="whitespace-nowrap">{t(`journal.page.sort.${k}`)}</Chip>
                ))}
              </div>
              {dir && (
                <button type="button" data-sort-dir={dir} onClick={flipDir}
                  className="mt-2 inline-flex items-center gap-2 min-h-[44px] px-3 text-sm rounded border"
                  style={{ borderColor: COLORS.field, color: COLORS.ink }}>
                  <SwapIcon />{t(`journal.page.dir.${sort}.${dir}`)}
                </button>
              )}
              <ul ref={listRef} aria-labelledby="journal-batches" className="mt-3" style={{ borderTop: `1px solid ${COLORS.line}` }}>
                {sorted.map((x) => {
                  const on = x.id === b.id;
                  const day = dayOf(x);
                  const dots = milestoneDots(x.batch_checkins, day);
                  const p = restProgress(day);
                  const ready = isReady(x, p.ready);
                  const aside = setAside(x);
                  const due = sort === "note" && !aside ? needsNote(x.batch_checkins, day) : null;
                  return (
                    <li key={x.id} data-flip={x.id}>
                      <button type="button" onClick={(e) => pick(x.id, e.currentTarget)} aria-pressed={on} data-batch={x.id}
                        className="k-room-ruled w-full flex items-center gap-3 px-2 py-3 text-start" style={{ background: on ? COLORS.sand : "transparent" }}>
                        <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full flex-none" style={{ background: swatchOf(x) }} />
                        {/* The batch line wraps instead of cutting off "EDP Inten…" in the narrow desktop column (audit L10). */}
                        <span className="flex-1 min-w-0 flex flex-col">
                          <span className="flex items-center gap-2 min-w-0">
                            <span data-mo-share={`batch-${x.id}`} className="truncate font-medium">{x.fragrance_name}</span>
                            {isFresh(x.created_at, x.batch_checkins, now) && (
                              <span className="flex-none px-1.5 text-micro font-semibold uppercase tracking-[0.12em] rtl:tracking-normal" style={{ background: COLORS.amber, color: COLORS.onAmber }}>{t("journal.page.newBadge")}</span>
                            )}
                          </span>
                          <span className="text-xs break-words" style={{ color: COLORS.dim }} data-row-line>
                            {t("journal.page.rowLine", { no: noOf(x), ...sizeOf(x), pct: x.concentration_pct })}
                          </span>
                          <span aria-hidden="true" className="relative block h-1.5 mt-2" style={{ background: COLORS.line }}>
                            <span className="k-journal-fill absolute inset-y-0 start-0" data-rest-state={aside ? "aside" : p.ready ? "rested" : undefined} style={{ width: `${ready ? 100 : p.fraction * 100}%` }} />
                          </span>
                          <span className="mt-1 flex items-baseline justify-between gap-2 text-xs">
                            <span data-ready data-state={x.state ?? "resting"} className="font-medium" style={{ color: aside ? COLORS.inkSoft : ready ? (COLORS.verdigrisText ?? COLORS.verdigris) : COLORS.ink }}>
                              {aside ? t("journal.page.state.asideLabel") : ready ? t("journal.page.ready") : t("journal.page.readyIn", { count: p.left })}
                            </span>
                            <span className="tabular-nums" style={{ color: COLORS.dim }}>{t("journal.page.progress", { n: p.day })}</span>
                          </span>
                          {due && (
                            <span data-due className="mt-1 text-xs font-medium" style={{ color: COLORS.actionText }}>
                              {t("journal.page.noteDue", { milestone: t(`journal.page.milestones.${due.k}`) })}
                            </span>
                          )}
                        </span>
                        <span dir="ltr" role="img" className="flex-none text-micro tracking-[0.05em]" style={{ color: COLORS.actionText }}
                          aria-label={t("journal.page.dotsLabel", { list: MILESTONES.map((m, i) => `${t(`journal.page.milestones.${m.k}`)} ${t(`journal.page.dots.${dots[i]}`)}`).join(", ") })}>
                          <span aria-hidden="true">{dots.map((d) => DOT_GLYPH[d]).join(" ")}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {lockedN > 0 && <ProCard title={t("journal.page.locked", { count: lockedN })} body={t("journal.page.lockedBody")} t={t} />}
              {batches && <JournalPatterns version={noteCount} />}
            </aside>
            <div className={`flex-[1_1_100%] lg:flex-1 min-w-0 ${phoneRecord}`} data-journal-record>
              {chosen && (
                <div className="lg:hidden mb-2 flex flex-wrap items-center justify-between gap-x-3">
                  <button type="button" onClick={backToList} data-journal-back
                    className="inline-flex items-center gap-2 min-h-[44px] text-sm underline underline-offset-4" style={{ color: COLORS.actionText }}>
                    <span aria-hidden="true" className="rtl:-scale-x-100">←</span>{t("journal.page.backToList")}
                  </button>
                  <span className="text-micro">
                    {t("journal.page.room")} <OtherRoomName room="journal" />
                  </span>
                  <button type="button" onClick={addNote} className="min-h-[44px] text-sm underline underline-offset-4" style={{ color: COLORS.actionText }}>
                    {t("journal.page.todayStrip.add")}
                  </button>
                </div>
              )}
            <BatchDetail key={b.id} b={b} day={dayOf(b)} pro={pro} canRemind={can(entitlements, "reminders")}
              noteRequested={chosen?.id === b.id && noteRequest === b.id} clearNoteRequest={setNoteRequest}
              oilBatches={oilBatches} canCompare={can(entitlements, "journal.insights")} onDeleted={removeBatch} promised={promised.get(b.id) ?? 0}
              recipeName={recipeNames.has(b.recipe_version_id) ? recipeLabel(recipeNames.get(b.recipe_version_id)) : ""}
              canNote={open.has(b.id)} dateAt={dateAt} metaOf={metaOf} onChange={replaceBatch} t={t} locale={locale} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function milestoneDotStyle(state, reached = state !== "future") {
  const noted = state === "note";
  return {
    background: noted ? COLORS.amber : COLORS.card,
    border: `1.5px ${reached ? "solid" : "dashed"} ${noted ? COLORS.amber : reached ? COLORS.ink : COLORS.field}`,
  };
}

function JournalRestFigure({ batch, day, t }) {
  const dots = milestoneDots(batch.batch_checkins, day);
  const names = MILESTONES.map((m, i) => `${t(`journal.page.milestones.${m.k}`)} ${t(`journal.page.dots.${dots[i]}`)}`).join(t("journal.page.tagSep"));
  const progress = t("journal.page.progress", { n: restProgress(day).day });
  return (
    <div data-room-figure className="flex w-full flex-col items-start gap-2 sm:w-auto">
      <p className="font-mono text-title-s tabular-nums">
        {t("journal.page.batchRest", { batch: t("journal.page.no", { no: noOf(batch) }), progress })}
      </p>
      <span role="img" aria-label={t("journal.page.dotsLabel", { list: names })} className="inline-flex gap-1.5">
        {dots.map((state, i) => (
          <span key={MILESTONES[i].k} aria-hidden="true" data-milestone-dot={state}
            className="h-3 w-3 rounded-full" style={milestoneDotStyle(state)} />
        ))}
      </span>
    </div>
  );
}

function BatchDetail({ b, day, pro, canRemind, oilBatches, canCompare, promised, recipeName, canNote, dateAt, metaOf, onChange, onDeleted, noteRequested, clearNoteRequest, t, locale }) {
  const notes = notesByMilestone(b.batch_checkins);
  const fold = !useMinWidth(1024);
  const reachedAt = MILESTONES[milestoneIndex(day)].k;
  const [ms, setMs] = useState(reachedAt);
  const m = MILESTONES.find((x) => x.k === ms) ?? MILESTONES[0];
  const p = restProgress(day);
  // Batch states (0046): marked ready early by smell, or set aside; day 90 still means ready.
  const ready = isReady(b, p.ready);
  const aside = setAside(b);
  const stateDate = b.state_at ? new Date(b.state_at).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", numberingSystem: "latn" }) : "";
  const [stateBusy, setStateBusy] = useState(false);
  const [stateMsg, setStateMsg] = useState("");
  const pos = trackPosition(day);
  const [askPro, setAskPro] = useState(false);
  const [remindBusy, setRemindBusy] = useState(false);
  const [remindMsg, setRemindMsg] = useState("");
  const remindOn = Boolean(b.remind) && canRemind;
  // Ready day (motion M4): the first time this batch is opened after its rest
  // is done, the track completes in verdigris and the line turns to "Ready".
  // Once per batch on this device; the words are the same either way.
  const [readyMoment] = useState(() => {
    try { return readyMomentDue(JSON.parse(localStorage.getItem(READY_SEEN_KEY) ?? "[]"), b.id, ready); } catch { return false; }
  });
  useEffect(() => { if (readyMoment) play("ready"); }, [readyMoment]);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(READY_SEEN_KEY, JSON.stringify(markReadySeen(JSON.parse(localStorage.getItem(READY_SEEN_KEY) ?? "[]"), b.id))); } catch { /* storage off */ }
  }, [b.id, ready]);
  const family = TIERS[b.tier] ? t(`families.${b.tier}.label`) : b.tier;
  const withNotes = MILESTONES.filter((x) => notes[x.k]);
  const [compareOn, setCompareOn] = useState(false);
  const rootRef = useRef(null);
  const scene = useSceneCtx(rootRef);
  const noteField = useRef(null);
  useEffect(() => {
    if (!noteRequested) return;
    if (ms !== reachedAt) {
      setMs(reachedAt);
      return;
    }
    const frame = requestAnimationFrame(() => {
      noteField.current?.focus();
      clearNoteRequest(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [noteRequested, ms, reachedAt, clearNoteRequest]);

  async function remind() {
    if (!canRemind) { setAskPro(true); return; }
    setRemindBusy(true); setRemindMsg("");
    try {
      const next = await toggleRemind(b.id, !b.remind);
      onChange({ id: b.id, remind: next?.remind ?? !b.remind });
      if (!b.remind) setRemindMsg(t("journal.page.remindNote"));
    } catch {
      setRemindMsg(t("journal.page.remindFailed"));
    } finally {
      setRemindBusy(false);
    }
  }

  async function changeState(next) {
    setStateBusy(true); setStateMsg("");
    try {
      const row = await setBatchState(b.id, next);
      onChange({ id: b.id, state: row?.state ?? next, state_at: row ? row.state_at : (next === "resting" ? null : new Date().toISOString()) });
    } catch {
      setStateMsg(t("journal.page.state.failed"));
    } finally {
      setStateBusy(false);
    }
  }
  const stateButton = (next, label) => (
    <button type="button" onClick={() => changeState(next)} disabled={stateBusy} data-state-action={next}
      className="min-h-[44px] underline underline-offset-4" style={{ color: COLORS.actionText }}>{t(`journal.page.state.${label}`)}</button>
  );

  // Phones keep the note's Save on the first screen: the state buttons go after the note, with the bell.
  const stateRow = (
    <>
      <div role="group" aria-label={t("journal.page.state.label")} className="mt-1 flex flex-wrap gap-x-4 text-sm" data-batch-state={b.state ?? "resting"}>
        {!aside && !ready && stateButton("ready", "markReady")}
        {!aside && stateButton("set_aside", "setAside")}
        {(aside || b.state === "ready") && stateButton("resting", "resting")}
      </div>
      <p role="status" className="text-xs empty:hidden" style={{ color: COLORS.danger }}>{stateMsg}</p>
    </>
  );

  function saved(checkin) {
    const list = (b.batch_checkins ?? []).filter((c) => c.id !== checkin.id);
    onChange({ id: b.id, batch_checkins: [...list, checkin] });
    const dot = rootRef.current?.querySelector(`[data-node="${m.k}"]`);
    scene?.add(() => noteSaved(scene, dot));
  }

  // The bell: in the header on wide screens; on phones after the note, which is the page's job (audit H5).
  const reminder = (
    <button type="button" onClick={remind} aria-pressed={remindOn} disabled={remindBusy}
      className="min-h-[44px] px-3.5 inline-flex items-center gap-2 text-sm rounded"
      style={{ border: `1px solid ${remindOn ? COLORS.verdigris : COLORS.ink}`, background: remindOn ? COLORS.verdigris : "transparent", color: remindOn ? COLORS.paper : COLORS.ink }}>
      <IconBell size={16} />
      {!canRemind && <><Lock size={12} /><span className="sr-only">{t("plan.names.pro")}</span></>}
      <span>{remindOn ? t("journal.page.reminded") : t("journal.page.remind")}</span>
    </button>
  );
  const reminderNote = (
    <>
      <p role="status" className="mt-2 text-xs empty:hidden" style={{ color: COLORS.inkSoft }}>{remindMsg}</p>
      {askPro && !canRemind && <ProCard title={t("journal.page.remindPro")} body={t("journal.page.remindBody")} t={t} />}
    </>
  );

  return (
    <section ref={rootRef} aria-labelledby="journal-batch" className="k-room-receipt min-w-0 p-3 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex flex-wrap gap-x-3 text-micro uppercase tracking-[0.15em] rtl:tracking-normal" style={{ color: COLORS.actionText }}>
            <span dir="ltr">{t("journal.page.no", { no: noOf(b) })}</span><span>{family}</span>
            <span className="font-mono text-xs normal-case tracking-normal" data-journal-day>{t("journal.page.progress", { n: p.day })}</span>
          </p>
          <h2 id="journal-batch" data-mo-share-to={`batch-${b.id}`} className="k-room-section-title mt-1 text-figure leading-tight break-words">{b.fragrance_name}</h2>
          <p className="mt-1 text-sm" style={{ color: COLORS.inkSoft }}>{metaOf(b)}</p>
          <p className="mt-1 text-sm" style={{ color: COLORS.inkSoft }}>
            {t("journal.page.poured", { date: dateAt(b, 0) })}.{" "}
            {aside
              ? <span data-state-line>{t("journal.page.state.asideOn", { date: stateDate })}</span>
              : b.state === "ready" && !p.ready
              ? <span data-state-line style={{ color: COLORS.verdigrisText ?? COLORS.verdigris }}>{t("journal.page.state.readyOn", { date: stateDate })}</span>
              : p.ready
              ? <span data-ready-moment={readyMoment ? "" : undefined} className={readyMoment ? "kx-ready-word inline-block" : undefined} style={{ color: COLORS.verdigrisText ?? COLORS.verdigris }}>{t("journal.page.ready")}</span>
              : t("journal.page.readyOn", { date: dateAt(b, 90) })}
          </p>
          {!fold && stateRow}
        </div>
        {!fold && reminder}
      </div>
      {!fold && reminderNote}

      {/* The rest timeline: five milestones, filled up to today. */}
      <div className="mt-3 sm:mt-5 lg:mt-7" role="group" aria-label={t("journal.page.timeline")}>
        <div className="k-milestones relative">
          <div aria-hidden="true" className="absolute top-[18px] h-[3px]" style={{ insetInlineStart: "10%", insetInlineEnd: "10%", background: COLORS.line }}>
            <div data-track-fill className="k-journal-fill kx-track-fill absolute inset-y-0 start-0" data-rest-state={aside ? "aside" : undefined} style={{ width: `${pos * 100}%` }} />
            {ready && !aside && <div data-ready-fill className={`k-journal-fill absolute inset-0${readyMoment ? " kx-ready-fill" : ""}`} data-rest-state={p.ready ? "rested" : undefined} />}
          </div>
          {pos < 1 && (
            <span aria-hidden="true" data-today className="absolute top-[8px] w-[2px] h-[23px]" style={{ insetInlineStart: `calc(10% + ${pos * 80}% - 1px)`, background: COLORS.ink }} />
          )}
          <div aria-hidden="true" className="k-journal-cursor" style={{ "--milestone": MILESTONES.indexOf(m), "--milestones": MILESTONES.length }} />
          <ol className="relative grid grid-cols-5">
            {MILESTONES.map((x) => {
              const has = Boolean(notes[x.k]);
              const past = x.days <= day;
              const on = x.k === m.k;
              const state = has ? "note" : past ? "reached" : "future";
              const name = t(`journal.page.milestones.${x.k}`);
              return (
                <li key={x.k} className="flex flex-col items-center gap-1.5 text-center min-w-0">
                  <button type="button" onClick={() => setMs(x.k)} aria-pressed={on} data-node={x.k}
                    aria-label={t("journal.page.nodeLabel", { name, date: dateAt(b, x.days), state: t(`journal.page.dots.${state}`) })}
                    className="hit-44 relative w-9 h-9 rounded-full inline-flex items-center justify-center text-xs"
                    style={{
                      ...milestoneDotStyle(state, past), color: COLORS.onAmber,
                    }}>
                    <span aria-hidden="true">{has ? "●" : ""}</span>
                  </button>
                  <span aria-hidden="true" className="text-caption leading-tight" style={{ fontWeight: on ? 600 : 400, color: past ? COLORS.ink : COLORS.dim }}>{name}</span>
                  <span aria-hidden="true" className="text-micro leading-tight hidden sm:block" style={{ color: COLORS.dim }}>{dateAt(b, x.days)}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* The milestone's note first: the reminder, the badge and Smell today all send people here to write it (audit H5). */}
      <div data-note-block className="mt-2 pt-2 sm:mt-3 sm:pt-3 lg:mt-7 lg:pt-5" style={{ borderTop: `1px solid ${COLORS.line}` }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl">{t(`journal.page.milestones.${m.k}`)} <span className="font-sans text-sm" style={{ color: COLORS.dim }}>{dateAt(b, m.days)}</span></h3>
          <button type="button" onClick={() => setCompareOn((v) => !v)} aria-expanded={compareOn}
            className="min-h-[44px] px-3 text-sm rounded hover:bg-[var(--c-sand)]" style={{ border: `1px solid ${COLORS.ink}` }}>
            {compareOn ? t("journal.page.compareOff") : t("journal.page.compare")}
          </button>
        </div>
        {m.days > day
          ? <p className="mt-3 text-sm" style={{ color: COLORS.inkSoft }}>{t("journal.page.future", { date: dateAt(b, m.days) })}</p>
          : <NoteEditor key={`${b.id}:${m.k}`} b={b} m={m} day={day} note={notes[m.k]} onSaved={saved} pro={pro} compact={fold} fieldRef={noteField} t={t} />}
        {compareOn && (
          <Compare notes={notes} withNotes={withNotes} b={b} dateAt={dateAt} t={t} />
        )}
      </div>
      {fold && <div data-reminder className="mt-5">{reminder}{reminderNote}{stateRow}</div>}

      {/* On phones the rest folds away under its titles. */}
      <MaturationCurve checkins={b.batch_checkins} fold={fold} t={t} />
      <OilOverlay batches={oilBatches} selectedId={b.id} locked={!canCompare} fold={fold} t={t}
        lockedCard={<ProCard title={t("journal.page.oil.proTitle")} body={t("journal.page.oil.proBody")} t={t} />} />
      <BatchCompare batches={oilBatches} selectedId={b.id} locked={!canCompare} fold={fold} t={t}
        lockedCard={<ProCard title={t("journal.page.cmp.proTitle")} body={t("journal.page.cmp.proBody")} t={t} />} />
      <BatchRecord b={b} onChange={onChange} onDeleted={onDeleted} promised={promised} readyOn={dateAt(b, 90)} fold={fold}
        recipeName={recipeName} canNote={canNote} />
    </section>
  );
}

// Sensory fields (0050): three lines and three scales, all optional.
const SENSE_LINES = ["opening", "heart", "drydown"];
const STRENGTHS = ["soft", "moderate", "strong"];
const SENSE_SCALES = [["projection", STRENGTHS], ["sillage", STRENGTHS], ["longevity", LASTS]];
const SENSE_KEYS = [...SENSE_LINES, ...SENSE_SCALES.map(([k]) => k)];
const senseValue = (k, v, t) => (k === "longevity" ? t(`buyer.lasts.${v}`) : STRENGTHS.includes(v) ? t(`journal.page.sensory.strength.${v}`) : v);

function NoteEditor({ b, m, day, note, onSaved, compact = false, fieldRef, t }) {
  const [text, setText] = useState(note?.note ?? "");
  const [rating, setRating] = useState(note?.rating ?? 0);
  const [tags, setTags] = useState(() => [...(note?.tags ?? [])]);
  const [sense, setSense] = useState(() => Object.fromEntries(SENSE_KEYS.map((k) => [k, note?.[k] ?? ""])));
  const [more, setMore] = useState(() => SENSE_KEYS.some((k) => note?.[k]));
  const [status, setStatus] = useState(null); // null | saving | saved | error | empty
  const [drying, setDrying] = useState(false); // the saved words settle from resin to ink
  const setOne = (k, v) => { setSense((x) => ({ ...x, [k]: v })); setStatus(null); };
  const chip = (on) => ({ border: `1px solid ${on ? COLORS.ink : COLORS.line}`, background: on ? COLORS.ink : "transparent", color: on ? COLORS.paper : COLORS.inkSoft });

  async function save() {
    const senses = Object.fromEntries(SENSE_KEYS.map((k) => [k, sense[k].trim() || null]));
    if (!text.trim() && !rating && !Object.values(senses).some(Boolean)) { setStatus("empty"); return; }
    setStatus("saving");
    try {
      const { checkin, queued } = await saveNote({
        id: note?.id ?? crypto.randomUUID(), batch_id: b.id, day, scheduled_day: note ? note.scheduled_day ?? null : m.days,
        note: text.trim() || null, rating: rating || null, tags: TAGS.filter((x) => tags.includes(x)), ...senses,
      });
      onSaved(checkin);
      setStatus(queued ? "queued" : "saved");
      setDrying(true);
      play("note");
    } catch {
      setStatus("error");
      play("fail");
    }
  }

  const id = `journal-note-${m.k}`;
  return (
    <div className={`flex flex-col ${compact ? "mt-2 gap-2" : "mt-4 gap-4"}`}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-sm" style={{ color: COLORS.inkSoft }}>{t("journal.page.note")}</label>
        <textarea ref={fieldRef} dir="auto" id={id} rows={compact ? 2 : 3} maxLength={280} value={text} onChange={(e) => { setText(e.target.value); setStatus(null); setDrying(false); }}
          data-drying={drying ? "" : undefined} onAnimationEnd={() => setDrying(false)}
          placeholder={t("journal.page.notePh")} className="px-3 py-2 rounded border text-base" style={{ borderColor: COLORS.field, background: COLORS.cardHi, color: COLORS.ink, resize: "vertical" }} />
      </div>
      <RatingRow value={rating} onChange={(n) => { setRating(n); setStatus(null); }} label={t("journal.page.rating")} itemLabel={(n) => t("journal.page.ratingN", { count: n })} size="sm" lead={t("journal.page.rating")} />
      <div role="group" aria-label={t("journal.page.tags")} className="flex flex-wrap gap-2">
        {TAGS.map((g) => {
          const on = tags.includes(g);
          return (
            <button key={g} type="button" aria-pressed={on} onClick={() => { setTags(on ? tags.filter((x) => x !== g) : [...tags, g]); setStatus(null); }}
              className="hit-44 min-h-[36px] min-w-11 px-2 sm:px-3 text-caption rounded" style={chip(on)}>{t(`journal.page.tag.${g}`)}</button>
          );
        })}
      </div>
      {/* Opens above Save, so Save never moves while it is closed (phones keep it on the first screen). */}
      {more && (
        <div id={`${id}-more`} data-sensory className="flex flex-col gap-3">
          {SENSE_LINES.map((k) => (
            <div key={k} className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-${k}`} className="text-sm" style={{ color: COLORS.inkSoft }}>{t(`journal.page.sensory.${k}`)}</label>
              <input dir="auto" id={`${id}-${k}`} maxLength={120} value={sense[k]} onChange={(e) => setOne(k, e.target.value)}
                className="min-h-[44px] px-3 rounded border text-base" style={{ borderColor: COLORS.field, background: COLORS.cardHi, color: COLORS.ink }} />
            </div>
          ))}
          {SENSE_SCALES.map(([k, list]) => (
            <div key={k} role="group" aria-label={t(`journal.page.sensory.${k}`)} data-sense={k} className="flex flex-wrap items-center gap-2">
              <span aria-hidden="true" className="text-sm w-full" style={{ color: COLORS.inkSoft }}>{t(`journal.page.sensory.${k}`)}</span>
              {list.map((v) => {
                const on = sense[k] === v;
                return (
                  <button key={v} type="button" aria-pressed={on} onClick={() => setOne(k, on ? "" : v)}
                    className="min-h-[36px] px-3 text-caption rounded" style={chip(on)}>{senseValue(k, v, t)}</button>
                );
              })}
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={status === "saving"} aria-busy={status === "saving" || undefined}
          className="kx-primary min-h-[48px] px-5 text-base font-medium rounded">
          {status === "saving" ? t("journal.page.saving") : t("journal.page.save")}
        </button>
        <button type="button" data-sensory-toggle aria-expanded={more} aria-controls={more ? `${id}-more` : undefined} onClick={() => setMore((v) => !v)}
          className="min-h-[44px] px-3 text-sm rounded underline underline-offset-4" style={{ color: COLORS.inkSoft }}>
          {more ? t("journal.page.sensory.less") : t("journal.page.sensory.more")}
        </button>
        <SaveState state={SAVE_STATE[status]}>{SAVE_TEXT[status] && t(SAVE_TEXT[status])}</SaveState>
      </div>
    </div>
  );
}

function Compare({ notes, withNotes, b, dateAt, t }) {
  const [a, setA] = useState(withNotes[0]?.k ?? "");
  const [z, setZ] = useState(withNotes[withNotes.length - 1]?.k ?? "");
  if (withNotes.length < 2) return <p className="mt-4 text-sm" style={{ color: COLORS.inkSoft }}>{t("journal.page.compareNone")}</p>;
  const select = (id, label, value, set) => (
    <label htmlFor={id} className="flex flex-col gap-1 text-sm min-w-[140px]" style={{ color: COLORS.inkSoft }}>
      {label}
      <select id={id} value={value} onChange={(e) => set(e.target.value)} className="min-h-[44px] px-2 rounded border" style={{ borderColor: COLORS.field, background: COLORS.cardHi, color: COLORS.ink }}>
        {withNotes.map((x) => <option key={x.k} value={x.k}>{t(`journal.page.milestones.${x.k}`)}</option>)}
      </select>
    </label>
  );
  const card = (k) => {
    const n = notes[k];
    const m = MILESTONES.find((x) => x.k === k);
    if (!n || !m) return null;
    const r = n.rating || 0;
    return (
      <article key={k} data-compare={k} className="p-4 rounded flex flex-col gap-2" style={{ border: `1px solid ${COLORS.line}`, background: COLORS.paper }}>
        <p className="flex justify-between gap-2 text-sm font-medium"><span>{t(`journal.page.milestones.${k}`)}</span><span style={{ color: COLORS.dim }}>{dateAt(b, m.days)}</span></p>
        {n.note && <p dir="auto">{n.note}</p>}
        {r > 0 && <RatingMark value={r} label={t("journal.page.ratingN", { count: r })} className="text-start" />}
        {n.tags?.length > 0 && <p className="text-sm" style={{ color: COLORS.inkSoft }}>{n.tags.map((g) => t(`journal.page.tag.${g}`)).join(t("journal.page.tagSep"))}</p>}
        {SENSE_KEYS.filter((s) => n[s]).map((s) => (
          <p key={s} dir="auto" data-sense-line={s} className="text-sm">{t("journal.page.sensory.line", { name: t(`journal.page.sensory.${s}`), value: senseValue(s, n[s], t) })}</p>
        ))}
      </article>
    );
  };
  return (
    <section aria-label={t("journal.page.compareTitle")} className="mt-5 flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        {select("journal-compare-a", t("journal.page.a"), a, setA)}
        {select("journal-compare-b", t("journal.page.b"), z, setZ)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">{card(a)}{card(z)}</div>
    </section>
  );
}
