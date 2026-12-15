import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { COLORS } from "../../lib/theme";
import { useI18n } from "../../i18n/I18nProvider";
import { listBottles, listWear } from "../../lib/wardrobeApi";
import { localDay } from "../../lib/wardrobe/day";
import { wearable } from "../../lib/wardrobe/suggest";
import Today from "./Today";
import Collection from "./Collection";
import Stats from "./Stats";
import Lists from "./Lists";
import Privacy from "./Privacy";
import RoomShell from "../kx/RoomShell";
import Button from "../kx/Button";

const SECTIONS = ["today", "collection", "stats", "lists"];

// The Wardrobe room (behind the "wardrobe" flag): your bottles, what you
// wore, what to reach for. Everything is private to the signed-in user.
export default function Wardrobe() {
  const { t, locale } = useI18n();
  const [params, setParams] = useSearchParams();
  const section = SECTIONS.includes(params.get("section")) ? params.get("section") : "today";
  const [today] = useState(() => localDay());
  const [state, setState] = useState({ loading: true, failed: false });
  const [bottles, setBottles] = useState([]);
  const [wear, setWear] = useState([]);
  const [logOpen, setLogOpen] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([listBottles(), listWear()])
      .then(([b, w]) => { if (live) { setBottles(b); setWear(w); setState({ loading: false, failed: false }); } })
      .catch(() => { if (live) setState({ loading: false, failed: true }); });
    return () => { live = false; };
  }, []);

  const go = (s) => {
    if (s !== "today") setLogOpen(false);
    setParams(s === "today" ? {} : { section: s }, { replace: true });
  };
  const loaded = !state.loading && !state.failed;
  const canLog = loaded && wearable(bottles).length > 0;
  const action = loaded && section === "today" && (canLog
    ? <Button data-room-primary aria-expanded={logOpen} aria-controls="wardrobe-wear-picker" onClick={() => setLogOpen((open) => !open)}>{t("wardrobe.today.logWearing")}</Button>
    : <Button data-room-primary onClick={() => go("collection")}>{t("wardrobe.today.goCollection")}</Button>);

  return (
    <RoomShell room="wardrobe" numeral="II" photo="kitchen-room-wardrobe" name={t("wardrobe.title")} lead={t("wardrobe.lead")} navLabel={t("wardrobe.tabsLabel")}
      figure={loaded && <WeekWear today={today} wear={wear} locale={locale} label={t("wardrobe.weekWear")} />}
      action={action}
      nav={SECTIONS.map((s) => ({ id: s, label: t(`wardrobe.tabs.${s}`), active: section === s, onClick: () => go(s) }))}>
      {state.loading ? (
        <p className="text-xs font-mono" role="status" style={{ color: COLORS.inkSoft }}>{t("wardrobe.loading")}</p>
      ) : state.failed ? (
        <p role="alert" className="text-sm" style={{ color: COLORS.danger }}>{t("wardrobe.loadFailed")}</p>
      ) : (
        <>
          {section === "today" && <Today bottles={bottles} wear={wear} today={today} onLogged={(w) => setWear((l) => [w, ...l])}
            logOpen={logOpen} />}
          {section === "collection" && <Collection bottles={bottles} wear={wear} today={today} setBottles={setBottles} onGone={(id) => setWear((l) => l.filter((w) => w.bottle_id !== id))} />}
          {section === "stats" && <Stats bottles={bottles} wear={wear} />}
          {section === "lists" && <Lists bottles={bottles} today={today} setBottles={setBottles} />}
          <Privacy />
        </>
      )}
    </RoomShell>
  );
}

function WeekWear({ today, wear, locale, label }) {
  const first = new Date(`${today}T12:00:00`);
  // The room tracks local calendar days. The week starts on Saturday in Egypt.
  first.setDate(first.getDate() - (first.getDay() + 1) % 7);
  const counts = new Map();
  for (const row of wear) counts.set(row.worn_on, (counts.get(row.worn_on) ?? 0) + 1);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: locale === "ar" ? "narrow" : "short" });
  const dateLabel = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", numberingSystem: "latn" });

  return (
    <div data-room-figure className="w-full max-w-xs">
      <p className="mb-1 text-sm">{label}</p>
      <ol aria-label={label} className="m-0 grid list-none grid-cols-7 gap-1 p-0">
        {Array.from({ length: 7 }, (_, offset) => {
          const date = new Date(first);
          date.setDate(date.getDate() + offset);
          const key = localDay(date);
          const count = counts.get(key) ?? 0;
          return (
            <li key={key} data-wear-day={key} aria-current={key === today ? "date" : undefined}
              className="min-w-0 border-t-2 py-1 text-center" style={{ borderColor: count ? COLORS.actionText : COLORS.line }}>
              <time dateTime={key} className="text-micro block" style={{ color: COLORS.inkSoft }}>
                <span aria-hidden="true">{weekday.format(date)}</span><span className="sr-only">{dateLabel.format(date)}</span>
              </time>
              <span dir="ltr" className="font-mono text-base tabular-nums">{count}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
