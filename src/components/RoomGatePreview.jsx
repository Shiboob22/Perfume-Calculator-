import React from "react";
import { COLORS, SHAPE } from "../lib/theme";
import { useI18n } from "../i18n/I18nProvider";
import WorkedExample from "./WorkedExample";

// Phase 4 (web enhancements, audit 03): what a signed-out visitor sees instead
// of the generic sign-in card when they follow a link into a room. Pure and
// static: example data only, labelled "Example", no fetch and no Supabase, so
// the gate stays light. Names of bottles, perfumes and houses never appear —
// rows are bars and shapes where a real room would show a name.

const DAY = 14;
const MILESTONE_DAYS = [0, 7, 14, 30, 90];

function ExampleChip({ t }) {
  return (
    <span data-example className={`inline-block px-2 py-0.5 text-xs font-semibold ${SHAPE.control}`}
      style={{ background: COLORS.sand, color: COLORS.inkSoft, border: `1px solid ${COLORS.line}` }}>
      {t("auth.gate.example")}
    </span>
  );
}

function Frame({ t, roomId, children }) {
  return (
    <figure data-room-preview={roomId} className={`p-6 ${SHAPE.panel}`}
      style={{ background: COLORS.card, border: `1px solid ${COLORS.line}` }}>
      <figcaption className="mb-4"><ExampleChip t={t} /></figcaption>
      {children}
    </figure>
  );
}

const bar = (width, tone = COLORS.amber) => (
  <span aria-hidden="true" className="block h-2 rounded-full"
    style={{ width, background: tone }} />
);

function JournalPreview({ t }) {
  const labels = t.raw("auth.gate.milestones") || [];
  return (
    <Frame t={t} roomId="journal">
      <p className="text-sm font-semibold" style={{ color: COLORS.ink }}>
        {t("journal.page.progress", { n: DAY })}
      </p>
      <div aria-hidden="true" className="relative mt-8 mb-2 h-1.5 rounded-full" style={{ background: COLORS.sand }}>
        <span className="absolute inset-y-0 start-0 rounded-full"
          style={{ width: `${(DAY / 90) * 100}%`, background: COLORS.amber }} />
        {MILESTONE_DAYS.map((d) => (
          <span key={d} className="absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full"
            style={{
              insetInlineStart: `calc(${(d / 90) * 100}% - 6px)`,
              background: d <= DAY ? COLORS.amber : COLORS.card,
              border: `2px solid ${d <= DAY ? COLORS.amber : COLORS.inkSoft}`,
            }} />
        ))}
      </div>
      <ol className="flex justify-between text-xs" style={{ color: COLORS.inkSoft }}>
        {labels.map((label) => <li key={label}>{label}</li>)}
      </ol>
    </Frame>
  );
}

function WardrobePreview({ t }) {
  return (
    <Frame t={t} roomId="wardrobe">
      <div aria-hidden="true" className="flex items-end gap-5">
        {[64, 88, 52].map((h) => (
          <div key={h} className="flex flex-col items-center gap-1.5">
            <span className="block w-4 rounded-sm" style={{ height: 14, background: COLORS.inkSoft }} />
            <span className="block w-9 rounded-sm" style={{ height: h, border: `2px solid ${COLORS.inkSoft}`, background: COLORS.sand }} />
          </div>
        ))}
      </div>
      <p className="sr-only">{t("auth.gate.wardrobeWeek")}</p>
      <div aria-hidden="true" className="mt-6 flex gap-2">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className="h-2.5 w-2.5 rounded-full"
            style={i < 5
              ? { background: COLORS.amber }
              : { border: `2px solid ${COLORS.inkSoft}` }} />
        ))}
      </div>
    </Frame>
  );
}

function AtlasPreview({ t }) {
  const rows = [["72%", "46%"], ["58%", "34%"], ["64%", "28%"]];
  return (
    <Frame t={t} roomId="atlas">
      <p className="sr-only">{t("auth.gate.namesHidden")}</p>
      <div aria-hidden="true" className="space-y-5">
        {rows.map(([a, b], i) => (
          <div key={i} className="space-y-2">
            {bar("38%", COLORS.sand)}
            <div className="flex gap-2 ps-4">{bar(a)}{bar(b, COLORS.inkSoft)}</div>
          </div>
        ))}
      </div>
    </Frame>
  );
}

function NosePreview({ t }) {
  return (
    <Frame t={t} roomId="nose">
      <p className="font-serif italic text-xl" style={{ color: COLORS.ink }}>
        “{t("auth.gate.noseQuery")}”
      </p>
      <div className="mt-5 space-y-4">
        {[0, 1].map((i) => (
          <div key={i}>
            <p className="mb-1.5 text-xs font-semibold" style={{ color: COLORS.inkSoft }}>{t("auth.gate.matches")}</p>
            <div aria-hidden="true" className="flex items-center gap-2">
              {bar("30%", COLORS.sand)}
              {bar("18%", COLORS.amber)}
            </div>
          </div>
        ))}
      </div>
      <p className="sr-only">{t("auth.gate.namesHidden")}</p>
    </Frame>
  );
}

function SalonPreview({ t }) {
  return (
    <Frame t={t} roomId="salon">
      <div aria-hidden="true" className="space-y-2.5">
        {bar("45%", COLORS.inkSoft)}
        {bar("85%", COLORS.sand)}
        {bar("70%", COLORS.sand)}
        {bar("55%", COLORS.sand)}
      </div>
      <p className="mt-5">
        <span className={`inline-block px-2 py-0.5 text-xs font-semibold ${SHAPE.control}`}
          style={{ background: COLORS.forest, color: COLORS.onInk }}>
          {t("site.compounding.rooms.salon.pill")}
        </span>
      </p>
    </Frame>
  );
}

const PREVIEWS = {
  journal: JournalPreview,
  wardrobe: WardrobePreview,
  atlas: AtlasPreview,
  nose: NosePreview,
  salon: SalonPreview,
};

/** The example preview for a gate room (`bench`, `journal`, …), or null outside the six. */
export default function RoomGatePreview({ roomId }) {
  const { t } = useI18n();
  if (roomId === "bench") {
    // The Bench gate shows the worked example the gate already carries.
    return (
      <div data-room-preview="bench">
        <p className="mb-3"><ExampleChip t={t} /></p>
        <WorkedExample />
      </div>
    );
  }
  const Preview = PREVIEWS[roomId];
  return Preview ? <Preview t={t} /> : null;
}
