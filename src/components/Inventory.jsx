import React, { useEffect, useRef, useState } from "react";
import { COLORS } from "../lib/theme";
import { TIERS } from "../lib/tiers";
import { listInventory, moveStock, listStockHistory, setLowStockThreshold } from "../lib/fragranceApi";
import { useI18n } from "../i18n/I18nProvider";
import { errorText } from "../i18n/errorText";
import ErrorState from "./kx/ErrorState";
import EmptyState from "./EmptyState";
import ListSkeleton from "./kx/ListSkeleton";
import { useFlip } from "../motion";
import RoomHeader from "./kx/RoomHeader";
import { Link } from "../motion";
import Supplies from "./inventory/Supplies";

function round2(n) {
  if (!Number.isFinite(n)) return "0.00";
  return (Math.round(n * 100) / 100).toFixed(2);
}

// A movement's day, in the page's language (Western digits, as the lists do it).
const fmtDay = (locale, iso) => new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

// One oil's last changes, newest first: date, what happened, the change, what was left.
function StockHistory({ state }) {
  const { t, locale } = useI18n();
  if (!state) return <ListSkeleton label={t("app.loading")} rows={2} />;
  if (state.failed) return <p className="text-sm" style={{ color: COLORS.danger }}>{t("inventory.historyFailed")}</p>;
  if (state.rows.length === 0) return <p className="text-sm" style={{ color: COLORS.inkSoft }}>{t("inventory.historyEmpty")}</p>;
  const day = new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : locale, { day: "numeric", month: "short", year: "numeric" });
  return (
    <ul className="text-sm divide-y" style={{ borderColor: COLORS.line }}>
      {state.rows.map((m) => {
        const d = Number(m.delta_g);
        const change = `${d > 0 ? "+" : d < 0 ? "−" : ""}${round2(Math.abs(d))}`;
        return (
          <li key={m.id} className="py-2 flex flex-wrap justify-between gap-x-4" style={{ borderColor: COLORS.line }}>
            <span>{t(`inventory.historyKinds.${m.kind}`)} <time dateTime={m.created_at} className="ms-2" style={{ color: COLORS.inkSoft }}>{day.format(new Date(m.created_at))}</time></span>
            <span>{t("inventory.historyLine", { change, after: round2(Number(m.stock_after_g)) })}{m.price_paid != null && <span className="ms-2" style={{ color: COLORS.inkSoft }}>{t("inventory.historyPaid", { paid: round2(Number(m.price_paid)) })}</span>}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function Inventory() {
  const { t, locale } = useI18n();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadError, setLoadError] = useState(null); // the list itself could not load
  const [restockAmounts, setRestockAmounts] = useState({});
  const [paidAmounts, setPaidAmounts] = useState({}); // what this purchase cost in total (0051), per oil
  const [paidLocal, setPaidLocal] = useState({}); // last priced purchase recorded in this visit, per oil
  const [kinds, setKinds] = useState({}); // what happened, per oil: bought | lost | counted
  const [busy, setBusy] = useState(null); // the oil whose change is being sent (no double send)
  const [history, setHistory] = useState({}); // per oil: { rows } | { failed } once opened
  // A row added or removed: the others slide to their places (motion M3).
  const listRef = useRef(null);
  useFlip(listRef, rows.map((r) => r.fragrance_id).join(","));

  async function refresh() {
    setLoading(true);
    setError(null);
    setLoadError(null);
    try {
      setRows(await listInventory());
    } catch (e) {
      setLoadError({ offline: typeof navigator !== "undefined" && navigator.onLine === false, text: errorText(t, e, "inventory.loadFailed") });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- load once; refresh is rebuilt every render

  async function loadHistory(fragranceId) {
    try {
      const rows = await listStockHistory(fragranceId);
      setHistory((h) => ({ ...h, [fragranceId]: { rows } }));
    } catch {
      setHistory((h) => ({ ...h, [fragranceId]: { failed: true } }));
    }
  }

  async function handleMove(fragranceId) {
    const kind = kinds[fragranceId] || "bought";
    const amount = parseFloat(restockAmounts[fragranceId]);
    // Weighed can be 0 (the bottle is empty); adding or losing nothing is no change.
    if (!Number.isFinite(amount) || amount < 0 || (amount === 0 && kind !== "counted")) return;
    // What the purchase cost, when typed: a bad value is left out rather
    // than holding up the stock move itself.
    const paidRaw = kind === "bought" ? paidAmounts[fragranceId] : "";
    const paidNum = paidRaw === "" || paidRaw == null ? NaN : Number(paidRaw);
    const paid = Number.isFinite(paidNum) && paidNum >= 0 ? paidNum : undefined;
    setBusy(fragranceId);
    setError(null);
    try {
      const item = await moveStock(fragranceId, kind, amount, paid);
      setRestockAmounts((a) => ({ ...a, [fragranceId]: "" }));
      if (paid !== undefined && item.price_per_gram != null) {
        setPaidLocal((p) => ({ ...p, [fragranceId]: { paid, grams: amount, at: new Date().toISOString() } }));
        setPaidAmounts((a) => ({ ...a, [fragranceId]: "" }));
      }
      setRows((prev) => prev.map((r) => (r.fragrance_id === fragranceId ? { ...r, stock_g: Number(item.stock_g) } : r)));
      if (history[fragranceId]) loadHistory(fragranceId);
    } catch (e) {
      setError(errorText(t, e, "inventory.moveFailed"));
    } finally {
      setBusy(null);
    }
  }

  async function handleThresholdChange(fragranceId, value) {
    const threshold = parseFloat(value);
    if (!Number.isFinite(threshold)) return;
    try {
      await setLowStockThreshold(fragranceId, threshold);
      setRows((prev) => prev.map((r) => (r.fragrance_id === fragranceId ? { ...r, low_stock_threshold_g: threshold } : r)));
    } catch (e) {
      setError(errorText(t, e, "inventory.thresholdFailed"));
    }
  }

  const lowStock = rows.filter((r) => r.stock_g <= r.low_stock_threshold_g);

  return (
    <div className="w-full max-w-3xl mx-auto p-6 sm:p-8" style={{ backgroundColor: COLORS.paper, color: COLORS.ink }}>
      <RoomHeader name={t("inventory.title")} className="!mb-3">
        {rows.length > 0 && (
          <p className="text-xs mt-3" style={{ color: COLORS.inkSoft }}>{t("inventory.tracked", { count: rows.length })}</p>
        )}
      </RoomHeader>
      <p className="text-sm mb-3" style={{ color: COLORS.inkSoft }}>
        {t("inventory.intro")}
      </p>
      {/* Oils arrive from Search; say so on the page, not only when it is empty (audit M11). */}
      {rows.length > 0 && (
        <p className="text-sm mb-6">
          <Link to="/app/search" data-add-oil className="inline-flex items-center min-h-[44px] underline underline-offset-4" style={{ color: COLORS.actionText }}>{t("inventory.addOil")}</Link>
        </p>
      )}
      {rows.length === 0 && <div className="mb-6" />}

      {loading && <ListSkeleton label={t("app.loading")} rows={3} framed />}
      {loadError && <ErrorState offline={loadError.offline} text={loadError.text} onRetry={refresh} />}
      {error && <p className="text-sm" style={{ color: COLORS.danger }}>{error}</p>}
      {!loading && !error && !loadError && rows.length === 0 && (
        <EmptyState text={t("inventory.empty")} action={t("inventory.emptyAction")} to="/app/search" />
      )}

      {lowStock.length > 0 && (
        <div className="mb-4 px-4 py-3 border rounded text-sm" style={{ borderColor: COLORS.danger, color: COLORS.danger, backgroundColor: COLORS.dangerBg }}>
          {t("inventory.lowStock", { count: lowStock.length, names: lowStock.map((r) => r.fragrances?.name).join(", ") })}
        </div>
      )}

      <div ref={listRef} className="space-y-3">
        {rows.map((r) => {
          const low = r.stock_g <= r.low_stock_threshold_g;
          return (
            <div key={r.fragrance_id} data-flip={r.fragrance_id} className="p-4 border rounded" style={{ borderColor: low ? COLORS.danger : COLORS.line, backgroundColor: COLORS.card }}>
              <div className="flex items-start justify-between">
                <div>
                  <div id={`inv-name-${r.fragrance_id}`} className="text-sm font-medium" style={{ color: COLORS.forestDeep }}>
                    {r.fragrances?.name || t("inventory.unknown")}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: COLORS.inkSoft }}>
                    {TIERS[r.fragrances?.tier] ? t(`families.${r.fragrances.tier}.label`) : r.fragrances?.tier}
                  </div>
                </div>
                <div className="text-end">
                  <div className="text-sm font-mono font-semibold" style={{ color: low ? COLORS.danger : COLORS.ink }}>
                    {round2(r.stock_g)} g
                  </div>
                  <div className="text-xs" style={{ color: COLORS.inkSoft }}>
                    {t("inventory.threshold", { grams: round2(r.low_stock_threshold_g) })}
                  </div>
                </div>
              </div>

              {/* Every box carries a visible label (audit M11); the oil's name joins it for screen readers. */}
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 items-end">
                <label className="w-44">
                  <span id={`inv-kind-${r.fragrance_id}`} className="block text-xs mb-1" style={{ color: COLORS.inkSoft }}>{t("inventory.kindField")}</span>
                  <select
                    data-move-kind
                    aria-labelledby={`inv-kind-${r.fragrance_id} inv-name-${r.fragrance_id}`}
                    value={kinds[r.fragrance_id] || "bought"}
                    onChange={(e) => setKinds({ ...kinds, [r.fragrance_id]: e.target.value })}
                    className="w-full px-2 min-h-[44px] text-sm border rounded"
                    style={{ borderColor: COLORS.field, backgroundColor: COLORS.cardHi, color: COLORS.ink }}
                  >
                    {["bought", "lost", "counted"].map((k) => <option key={k} value={k}>{t(`inventory.kinds.${k}`)}</option>)}
                  </select>
                </label>
                <div className="flex-1 min-w-[9rem]">
                  <span id={`inv-add-${r.fragrance_id}`} className="block text-xs mb-1" style={{ color: COLORS.inkSoft }}>{t(`inventory.amountField.${kinds[r.fragrance_id] || "bought"}`)}</span>
                  <span className="flex gap-2">
                    <input
                      type="number" step="0.1" min="0" inputMode="decimal"
                      aria-labelledby={`inv-add-${r.fragrance_id} inv-name-${r.fragrance_id}`}
                      value={restockAmounts[r.fragrance_id] || ""}
                      onChange={(e) => setRestockAmounts({ ...restockAmounts, [r.fragrance_id]: e.target.value })}
                      className="flex-1 min-w-0 px-3 min-h-[44px] font-mono text-sm border rounded"
                      style={{ borderColor: COLORS.field, backgroundColor: COLORS.cardHi, color: COLORS.ink }}
                    />
                    <button
                      type="button"
                      data-move-record
                      disabled={busy === r.fragrance_id}
                      onClick={() => handleMove(r.fragrance_id)}
                      className="kx-primary px-3 min-h-[44px] text-sm font-semibold rounded"
                    >
                      {t("inventory.record")}
                    </button>
                  </span>
                </div>
                {(kinds[r.fragrance_id] || "bought") === "bought" && (
                  <label className="w-36">
                    <span id={`inv-paid-${r.fragrance_id}`} className="block text-xs mb-1" style={{ color: COLORS.inkSoft }}>{t("inventory.paid")}</span>
                    <input
                      type="number" step="any" min="0" inputMode="decimal" data-inventory-paid
                      aria-labelledby={`inv-paid-${r.fragrance_id} inv-name-${r.fragrance_id}`}
                      value={paidAmounts[r.fragrance_id] || ""}
                      onChange={(e) => setPaidAmounts((a) => ({ ...a, [r.fragrance_id]: e.target.value }))}
                      className="w-full px-2 min-h-[44px] font-mono text-sm border rounded"
                      style={{ borderColor: COLORS.field, backgroundColor: COLORS.cardHi, color: COLORS.ink }}
                    />
                  </label>
                )}
                <label className="w-28">
                  <span id={`inv-warn-${r.fragrance_id}`} className="block text-xs mb-1" style={{ color: COLORS.inkSoft }}>{t("inventory.warnField")}</span>
                  <input
                    type="number" step="1" inputMode="decimal"
                    aria-labelledby={`inv-warn-${r.fragrance_id} inv-name-${r.fragrance_id}`}
                    defaultValue={r.low_stock_threshold_g}
                    onBlur={(e) => handleThresholdChange(r.fragrance_id, e.target.value)}
                    className="w-full px-2 min-h-[44px] font-mono text-sm border rounded"
                    style={{ borderColor: COLORS.field, backgroundColor: COLORS.cardHi, color: COLORS.ink }}
                  />
                </label>
              </div>

              {(paidLocal[r.fragrance_id] || r.last_paid) && (
                <p data-last-paid className="mt-2 text-xs" style={{ color: COLORS.inkSoft }}>
                  {t("inventory.lastPaid", { paid: round2(Number((paidLocal[r.fragrance_id] || r.last_paid).paid)), grams: round2(Number((paidLocal[r.fragrance_id] || r.last_paid).grams)), date: fmtDay(locale, (paidLocal[r.fragrance_id] || r.last_paid).at) })}
                </p>
              )}
              <details data-stock-history className="mt-3" onToggle={(e) => { if (e.currentTarget.open && !history[r.fragrance_id]) loadHistory(r.fragrance_id); }}>
                <summary className="cursor-pointer inline-flex items-center min-h-[44px] text-sm underline underline-offset-4" style={{ color: COLORS.actionText }}>
                  {t("inventory.history")}
                </summary>
                <StockHistory state={history[r.fragrance_id]} />
              </details>
            </div>
          );
        })}
      </div>

      <Supplies />
    </div>
  );
}
