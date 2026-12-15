import React, { useEffect, useState } from "react";
import { COLORS } from "../../lib/theme";
import { listSupplies, addSupply, moveSupply, setSupplyWarn, setSupplyUnitCost, setSupplyPerBottle, deleteSupply, listSupplyHistory, supplyLow } from "../../lib/fragranceApi";
import { useI18n } from "../../i18n/I18nProvider";
import { errorText } from "../../i18n/errorText";
import ListSkeleton from "../kx/ListSkeleton";

const UNITS = ["pcs", "ml", "g"];
const KINDS = ["bought", "used", "counted"];
const num = (n) => String(Math.round(Number(n) * 100) / 100);
const fmtDay = (locale, iso) => new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
const box = { borderColor: COLORS.field, backgroundColor: COLORS.cardHi, color: COLORS.ink };
const label = "block text-xs mb-1";

function History({ state, unit }) {
  const { t, locale } = useI18n();
  if (!state) return <ListSkeleton label={t("app.loading")} rows={2} />;
  if (state.failed) return <p className="text-sm" style={{ color: COLORS.danger }}>{t("inventory.historyFailed")}</p>;
  if (state.rows.length === 0) return <p className="text-sm" style={{ color: COLORS.inkSoft }}>{t("inventory.historyEmpty")}</p>;
  const day = new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : locale, { day: "numeric", month: "short", year: "numeric" });
  return (
    <ul className="text-sm divide-y" style={{ borderColor: COLORS.line }}>
      {state.rows.map((m) => {
        const d = Number(m.delta);
        const change = `${d > 0 ? "+" : d < 0 ? "−" : ""}${num(Math.abs(d))}`;
        return (
          <li key={m.id} className="py-2 flex flex-wrap justify-between gap-x-4" style={{ borderColor: COLORS.line }}>
            <span>{t(`inventory.supplies.kinds.${m.kind}`)} <time dateTime={m.created_at} className="ms-2" style={{ color: COLORS.inkSoft }}>{day.format(new Date(m.created_at))}</time></span>
            <span className="font-mono">{t("inventory.supplies.historyLine", { change, after: num(m.stock_after), unit: t(`inventory.supplies.unitShort.${unit}`) })}{m.price_paid != null && <span className="ms-2" style={{ color: COLORS.inkSoft }}>{t("inventory.historyPaid", { paid: num(m.price_paid) })}</span>}</span>
          </li>
        );
      })}
    </ul>
  );
}

// Bottles, caps, labels, packaging, alcohol (0049). Counted by hand only.
export default function Supplies() {
  const { t, locale } = useI18n();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [draft, setDraft] = useState({ name: "", unit: "pcs", warn: "" });
  const [kinds, setKinds] = useState({});
  const [amounts, setAmounts] = useState({});
  const [paidAmounts, setPaidAmounts] = useState({}); // what this purchase cost in total (0051), per supply
  const [busy, setBusy] = useState(null);
  const [history, setHistory] = useState({});
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    listSupplies().then(setRows).catch((e) => { setRows([]); setError(errorText(t, e, "inventory.supplies.loadFailed")); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- load once

  const put = (s) => setRows((prev) => prev.map((r) => (r.id === s.id ? { ...r, ...s } : r)));
  async function run(id, fn) {
    setBusy(id);
    setError(null);
    try { await fn(); } catch (e) { setError(errorText(t, e, "inventory.supplies.saveFailed")); } finally { setBusy(null); }
  }
  async function loadHistory(id) {
    try { const list = await listSupplyHistory(id); setHistory((h) => ({ ...h, [id]: { rows: list } })); }
    catch { setHistory((h) => ({ ...h, [id]: { failed: true } })); }
  }

  const add = (e) => {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) return;
    run("new", async () => {
      const s = await addSupply({ name, unit: draft.unit, warn_below: draft.warn === "" ? null : Number(draft.warn) });
      setRows((prev) => [...prev, s].sort((a, b) => a.name.localeCompare(b.name)));
      setDraft({ name: "", unit: draft.unit, warn: "" });
    });
  };
  const move = (s) => {
    const kind = kinds[s.id] || "bought";
    const n = parseFloat(amounts[s.id]);
    if (!Number.isFinite(n) || n < 0 || (n === 0 && kind !== "counted")) return;
    // What the purchase cost, when typed: a bad value is left out rather
    // than holding up the stock move itself.
    const paidRaw = kind === "bought" ? paidAmounts[s.id] : "";
    const paidNum = paidRaw === "" || paidRaw == null ? NaN : Number(paidRaw);
    const paid = Number.isFinite(paidNum) && paidNum >= 0 ? paidNum : undefined;
    run(s.id, async () => {
      put(await moveSupply(s.id, kind, n, paid));
      setAmounts((a) => ({ ...a, [s.id]: "" }));
      if (paid !== undefined) setPaidAmounts((a) => ({ ...a, [s.id]: "" }));
      if (history[s.id]) loadHistory(s.id);
    });
  };
  const costEach = (s, v) => {
    const next = v.trim() === "" ? null : Number(v);
    if ((next !== null && (!Number.isFinite(next) || next < 0)) || next === (s.unit_cost == null ? null : Number(s.unit_cost))) return;
    run(s.id, async () => put(await setSupplyUnitCost(s.id, next)));
  };
  const perBottle = (s, v) => run(s.id, async () => put(await setSupplyPerBottle(s.id, v)));
  const warn = (s, v) => {
    const next = v.trim() === "" ? null : Number(v);
    if ((next !== null && (!Number.isFinite(next) || next < 0)) || next === (s.warn_below == null ? null : Number(s.warn_below))) return;
    run(s.id, async () => put(await setSupplyWarn(s.id, next)));
  };
  const remove = (s) => {
    if (confirm !== s.id) { setConfirm(s.id); return; }
    run(s.id, async () => { await deleteSupply(s.id); setRows((prev) => prev.filter((r) => r.id !== s.id)); setConfirm(null); });
  };

  return (
    <section data-supplies aria-labelledby="supplies-title" className="mt-10">
      <h2 id="supplies-title" className="font-serif text-title-s mb-1">{t("inventory.supplies.title")}</h2>
      <p className="text-sm mb-4" style={{ color: COLORS.inkSoft }}>{t("inventory.supplies.intro")}</p>

      <form onSubmit={add} data-supply-add className="flex flex-wrap gap-x-3 gap-y-2 items-end mb-4">
        <label className="flex-1 min-w-[10rem]">
          <span className={label} style={{ color: COLORS.inkSoft }}>{t("inventory.supplies.name")}</span>
          <input dir="auto" maxLength={60} value={draft.name} placeholder={t("inventory.supplies.namePlaceholder")} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="w-full px-3 min-h-[44px] text-sm border rounded" style={box} />
        </label>
        <label className="w-28">
          <span className={label} style={{ color: COLORS.inkSoft }}>{t("inventory.supplies.unit")}</span>
          <select value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} className="w-full px-2 min-h-[44px] text-sm border rounded" style={box}>
            {UNITS.map((u) => <option key={u} value={u}>{t(`inventory.supplies.units.${u}`)}</option>)}
          </select>
        </label>
        <label className="w-28">
          <span className={label} style={{ color: COLORS.inkSoft }}>{t("inventory.supplies.warn")}</span>
          <input type="number" min="0" step="1" inputMode="decimal" value={draft.warn} onChange={(e) => setDraft({ ...draft, warn: e.target.value })} className="w-full px-2 min-h-[44px] font-mono text-sm border rounded" style={box} />
        </label>
        <button type="submit" disabled={busy === "new" || !draft.name.trim()} className="kx-primary px-3 min-h-[44px] text-sm font-semibold rounded">{t("inventory.supplies.add")}</button>
      </form>

      {error && <p role="alert" className="text-sm mb-3" style={{ color: COLORS.danger }}>{error}</p>}
      {rows === null && <ListSkeleton label={t("app.loading")} rows={2} framed />}
      {rows?.length === 0 && !error && <p className="text-sm" style={{ color: COLORS.inkSoft }}>{t("inventory.supplies.empty")}</p>}

      <div className="space-y-3">
        {rows?.map((s) => {
          const low = supplyLow(s);
          const kind = kinds[s.id] || "bought";
          const unit = t(`inventory.supplies.unitShort.${s.unit}`);
          const nameId = `sup-name-${s.id}`;
          return (
            <div key={s.id} data-supply={s.name} className="p-4 border rounded" style={{ borderColor: low ? COLORS.danger : COLORS.line, backgroundColor: COLORS.card }}>
              <div className="flex items-start justify-between gap-3">
                <div id={nameId} dir="auto" className="text-sm font-medium min-w-0 break-words" style={{ color: COLORS.forestDeep }}>{s.name}</div>
                <div data-supply-stock className="text-sm font-mono font-semibold shrink-0" style={{ color: low ? COLORS.danger : COLORS.ink }}>{num(s.stock)} {unit}</div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 items-end">
                <label className="w-36">
                  <span id={`sup-kind-${s.id}`} className={label} style={{ color: COLORS.inkSoft }}>{t("inventory.kindField")}</span>
                  <select data-supply-kind aria-labelledby={`sup-kind-${s.id} ${nameId}`} value={kind} onChange={(e) => setKinds({ ...kinds, [s.id]: e.target.value })} className="w-full px-2 min-h-[44px] text-sm border rounded" style={box}>
                    {KINDS.map((k) => <option key={k} value={k}>{t(`inventory.supplies.kinds.${k}`)}</option>)}
                  </select>
                </label>
                <div className="flex-1 min-w-[9rem]">
                  <span id={`sup-amt-${s.id}`} className={label} style={{ color: COLORS.inkSoft }}>{t(`inventory.supplies.amount.${kind}`, { unit })}</span>
                  <span className="flex gap-2">
                    <input data-supply-amount type="number" min="0" step="any" inputMode="decimal" aria-labelledby={`sup-amt-${s.id} ${nameId}`} value={amounts[s.id] || ""} onChange={(e) => setAmounts({ ...amounts, [s.id]: e.target.value })} className="flex-1 min-w-0 px-3 min-h-[44px] font-mono text-sm border rounded" style={box} />
                    <button type="button" data-supply-record disabled={busy === s.id} onClick={() => move(s)} className="kx-primary px-3 min-h-[44px] text-sm font-semibold rounded">{t("inventory.record")}</button>
                  </span>
                </div>
                <label className="w-28">
                  <span id={`sup-warn-${s.id}`} className={label} style={{ color: COLORS.inkSoft }}>{t("inventory.supplies.warn")}</span>
                  <input type="number" min="0" step="1" inputMode="decimal" aria-labelledby={`sup-warn-${s.id} ${nameId}`} defaultValue={s.warn_below ?? ""} onBlur={(e) => warn(s, e.target.value)} className="w-full px-2 min-h-[44px] font-mono text-sm border rounded" style={box} />
                </label>
                {kind === "bought" && (
                  <label className="w-32">
                    <span id={`sup-paid-${s.id}`} className={label} style={{ color: COLORS.inkSoft }}>{t("inventory.paid")}</span>
                    <input type="number" min="0" step="any" inputMode="decimal" data-supply-paid aria-labelledby={`sup-paid-${s.id} ${nameId}`} value={paidAmounts[s.id] || ""} onChange={(e) => setPaidAmounts((a) => ({ ...a, [s.id]: e.target.value }))} className="w-full px-2 min-h-[44px] font-mono text-sm border rounded" style={box} />
                  </label>
                )}
                <label className="w-28">
                  <span id={`sup-cost-${s.id}`} className={label} style={{ color: COLORS.inkSoft }}>{t("inventory.supplies.costEach")}</span>
                  <input key={`${s.id}-${s.unit_cost ?? ""}`} type="number" min="0" step="any" inputMode="decimal" data-supply-cost aria-labelledby={`sup-cost-${s.id} ${nameId}`} defaultValue={s.unit_cost ?? ""} onBlur={(e) => costEach(s, e.target.value)} className="w-full px-2 min-h-[44px] font-mono text-sm border rounded" style={box} />
                </label>
              </div>
              <label className="mt-2 flex items-center gap-2 min-h-[44px] w-fit text-sm cursor-pointer" style={{ color: COLORS.inkSoft }}>
                <input type="checkbox" data-supply-per-bottle checked={!!s.per_bottle} onChange={(e) => perBottle(s, e.target.checked)} className="w-5 h-5" />
                {t("inventory.supplies.perBottle")}
              </label>
              {s.last_paid && (
                <p data-supply-last-paid className="mt-1 text-xs" style={{ color: COLORS.inkSoft }}>
                  {t("inventory.supplies.lastPaid", { paid: num(s.last_paid.paid), date: fmtDay(locale, s.last_paid.at) })}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-start justify-between gap-x-4">
                <details data-supply-history onToggle={(e) => { if (e.currentTarget.open && !history[s.id]) loadHistory(s.id); }} className="flex-1">
                  <summary className="cursor-pointer inline-flex items-center min-h-[44px] text-sm underline underline-offset-4" style={{ color: COLORS.actionText }}>{t("inventory.history")}</summary>
                  <History state={history[s.id]} unit={s.unit} />
                </details>
                <button type="button" data-supply-delete disabled={busy === s.id} onClick={() => remove(s)} onBlur={() => setConfirm(null)} className="min-h-[44px] text-sm underline underline-offset-4" style={{ color: COLORS.danger }}>
                  {confirm === s.id ? t("inventory.supplies.confirmDelete") : t("inventory.supplies.delete")}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
