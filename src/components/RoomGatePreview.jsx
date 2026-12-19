import React from "react";
import { COLORS, SHAPE } from "../lib/theme";
import { useI18n } from "../i18n/I18nProvider";
import WorkedExample, { BottleLabel, WORKED_EXAMPLE } from "./WorkedExample";

// Phase 4 (web enhancements, audit 03): what a signed-out visitor sees instead
// of the generic sign-in card when they follow a link into a room. Pure and
// static: labelled examples with anonymous bottles and generic accords.
// The previews use local copy and sample values only.

const DAY = 14;
const MILESTONE_DAYS = [0, 7, 14, 30, 90];
const WEAR_DAYS = 7;

function matchText(t) {
  return t("auth.gate.matches");
}

function journalDay(t) {
  return t("journal.page.progress", { n: DAY });
}

const SUMMARIES = {
  bench: (t) => t("auth.gate.benchTotal", { grams: WORKED_EXAMPLE.total, unit: t("units.g") }),
  journal: journalDay,
  wardrobe: (t) => t("auth.gate.wearDays", { days: WEAR_DAYS }),
  atlas: matchText,
  nose: matchText,
  salon: (t) => t("auth.gate.recipe"),
};

export function RoomGateSummary({ roomId, bottle }) {
  const { t } = useI18n();
  return (
    <p data-room-preview-summary={roomId} className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm md:hidden" style={{ color: COLORS.ink }}>
      {bottle ? (
        <><span>{t("auth.gate.yourBottle")}</span><BottleLabel bottle={bottle} /></>
      ) : (
        <><ExampleChip t={t} /><span className="font-semibold">{SUMMARIES[roomId](t)}</span></>
      )}
    </p>
  );
}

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

function JournalPreview({ t }) {
  const labels = t.raw("auth.gate.milestones") || [];
  const position = MILESTONE_DAYS.indexOf(DAY) / (MILESTONE_DAYS.length - 1);
  return (
    <Frame t={t} roomId="journal">
      <p className="text-sm font-semibold" style={{ color: COLORS.ink }}>{journalDay(t)}</p>
      <div className="relative mt-5">
        {/* Like the batch timeline, the track follows equally spaced milestones. */}
        <div aria-hidden="true" className={`absolute inset-x-[10%] top-[5px] h-0.5 ${SHAPE.control}`} style={{ background: COLORS.line }}>
          <span className={`absolute inset-y-0 start-0 ${SHAPE.control}`} style={{ width: `${position * 100}%`, background: COLORS.actionText }} />
        </div>
        <ol role="list" className="relative grid grid-cols-5 gap-y-1 text-center text-xs" style={{ color: COLORS.inkSoft }}>
          {MILESTONE_DAYS.map((day, i) => (
            <li key={day} className="flex min-w-0 flex-col items-center gap-2 px-0.5">
              <span aria-hidden="true" data-gate-day={day} className="h-3 w-3 rounded-full"
                style={{
                  background: day === DAY ? COLORS.actionText : COLORS.card,
                  border: `1.5px ${day > DAY ? "dashed" : "solid"} ${day > DAY ? COLORS.field : COLORS.actionText}`,
                }} />
              <span className="break-words">{labels[i]}</span>
            </li>
          ))}
        </ol>
      </div>
    </Frame>
  );
}

function WardrobePreview({ t }) {
  return (
    <Frame t={t} roomId="wardrobe">
      <div aria-hidden="true" className="flex items-end gap-5">
        {[64, 88, 52].map((h) => (
          <div key={h} className="flex flex-col items-center gap-1.5">
            <span className={`block w-4 ${SHAPE.control}`} style={{ height: 14, background: COLORS.inkSoft }} />
            <span className={`block w-9 ${SHAPE.control}`} style={{ height: h, border: `2px solid ${COLORS.inkSoft}`, background: COLORS.sand }} />
          </div>
        ))}
      </div>
      <p className="sr-only">{t("auth.gate.wardrobeWeek")}</p>
      <div aria-hidden="true" className="mt-6 flex gap-2">
        {Array.from({ length: WEAR_DAYS }, (_, i) => (
          <span key={i} className="h-2.5 w-2.5 rounded-full"
            style={i < 5
              ? { background: COLORS.amber }
              : { border: `2px solid ${COLORS.inkSoft}` }} />
        ))}
      </div>
    </Frame>
  );
}

function AccordPreview({ t, roomId }) {
  return (
    <Frame t={t} roomId={roomId}>
      {roomId === "nose" && (
        <p className="mb-4 font-serif italic text-xl" style={{ color: COLORS.ink }}>
          “{t("auth.gate.noseQuery")}”
        </p>
      )}
      <p className="text-sm font-semibold" style={{ color: COLORS.ink }}>{matchText(t)}</p>
      <div aria-hidden="true" className="mt-3 flex gap-2">
        {[["32%", true], ["23%", true], ["16%", false]].map(([width, matched]) => (
          <span key={width} data-example-accord={matched ? "matched" : "other"} className={`h-1.5 ${SHAPE.control}`}
            style={{ width, background: matched ? COLORS.actionText : COLORS.line }} />
        ))}
      </div>
      <p className="sr-only">{t("auth.gate.namesHidden")}</p>
    </Frame>
  );
}

function SalonPreview({ t }) {
  return (
    <Frame t={t} roomId="salon">
      <div className={`k-room-receipt p-4 ${SHAPE.panel}`} style={{ border: `1px solid ${COLORS.line}` }}>
        <p className="font-mono text-title-s tabular-nums">{t("auth.gate.recipe")}</p>
        <p className="mt-1 text-sm" style={{ color: COLORS.inkSoft }}>{t("auth.gate.recipeRest")}</p>
        <p className="mt-4">
          <span className={`inline-block px-2 py-0.5 text-xs font-semibold ${SHAPE.control}`}
            style={{ background: COLORS.inkBand, color: COLORS.onInk }}>
            {t("site.compounding.rooms.salon.pill")}
          </span>
        </p>
      </div>
    </Frame>
  );
}

const PREVIEWS = {
  journal: JournalPreview,
  wardrobe: WardrobePreview,
  atlas: AccordPreview,
  nose: AccordPreview,
  salon: SalonPreview,
};

/** The example preview for a gate room (`bench`, `journal`, …), or null outside the six. */
export default function RoomGatePreview({ roomId, bottle }) {
  const { t } = useI18n();
  if (roomId === "bench") {
    return <WorkedExample data-room-preview="bench" badge={<ExampleChip t={t} />} bottle={bottle} />;
  }
  const Preview = PREVIEWS[roomId];
  return Preview ? <Preview t={t} roomId={roomId} /> : null;
}
