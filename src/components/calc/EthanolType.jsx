import React, { useEffect, useRef, useState } from "react";
import { COLORS } from "../../lib/theme";
import { fmt2 } from "../../lib/calc";
import { listEthanolTypes, addEthanolType, setEthanolTypePrice, ethanolNameTaken, DEFAULT_ETHANOL_TYPE } from "../../lib/ethanolTypes";
import SaveState from "../kx/SaveState";

// The Bench's ethanol type and its price (0051): the type is one of the
// user's own named ethanols, each carrying the last price paid per litre.
// Choosing a type fills the price; typing a price saves it back to the
// type on blur, with no save button. One field, two homes: Free under
// "Add details", Pro in the cost card's ethanol row — `price`, `onPrice`
// and `onType` are the Calculator's, so both write the same state. The
// density is untouched: it never depends on the type.
const ADD = "__add";

export default function EthanolType({ t, price, onPrice, typeId, onType, selectId = "calc-ethanol-type", priceId = "calc-ethanol-price", priceLabel, unit, className = "" }) {
  const [types, setTypes] = useState(null); // null until loaded
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [save, setSave] = useState(null); // { state, name } for SaveState
  const [typed, setTyped] = useState(false); // the price was edited since the type filled it
  const loadedFor = useRef(typeId);
  const sel = (types || []).find((x) => x.id === typeId) || null;

  // Load the user's types once. A user with none gets the default type, so
  // there is always one to choose. The draft's type wins; otherwise the
  // most recently used. A price already in the field (a draft) is kept.
  useEffect(() => {
    let live = true;
    (async () => {
      let list = await listEthanolTypes().catch(() => []);
      if (!list.length) {
        // An insert that answers with no row must not crash the Bench.
        try { list = [await addEthanolType(DEFAULT_ETHANOL_TYPE)].filter(Boolean); }
        catch { list = await listEthanolTypes().catch(() => []); }
      }
      if (!live) return;
      setTypes(list);
      const chosen = list.find((x) => x.id === loadedFor.current) || list[0] || null;
      if (chosen && chosen.id !== loadedFor.current) {
        onType(chosen);
        if (price === "" || price == null) onPrice(chosen.price_per_l == null ? "" : String(chosen.price_per_l));
      }
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once; the draft's type is read at mount
  }, []);

  function choose(type) {
    loadedFor.current = type?.id ?? "";
    setTyped(false);
    setSave(null);
    onType(type);
    onPrice(type?.price_per_l == null ? "" : String(type.price_per_l));
  }

  async function submitName(e) {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    try {
      const created = await addEthanolType(name);
      setTypes((ts) => [created, ...(ts || [])]);
      setAdding(false);
      setNewName("");
      choose(created);
    } catch (err) {
      if (!ethanolNameTaken(err)) return;
      const list = await listEthanolTypes().catch(() => []);
      setTypes(list);
      const found = list.find((x) => x.name.toLowerCase() === name.toLowerCase());
      setAdding(false);
      setNewName("");
      if (found) choose(found);
    }
  }

  // Typing a price and leaving the field saves it to the chosen type.
  // A blank or invalid price saves nothing: the type keeps its last price.
  async function savePrice() {
    if (!sel || !typed) return;
    const v = price === "" || price == null ? NaN : Number(price);
    if (!Number.isFinite(v) || v < 0) return;
    if (sel.price_per_l != null && Number(sel.price_per_l) === v) { setTyped(false); return; }
    setSave({ state: "working", name: sel.name });
    try {
      const saved = await setEthanolTypePrice(sel.id, v);
      setTypes((ts) => (ts || []).map((x) => (x.id === sel.id ? saved : x)));
      setSave({ state: "saved", name: sel.name });
      setTyped(false);
    } catch {
      setSave({ state: "failed", name: sel.name });
    }
  }

  const field = "w-full px-2 min-h-[44px] text-sm border rounded";
  const style = { borderColor: COLORS.field, background: COLORS.cardHi, color: COLORS.ink };
  const savedPrice = !typed && sel?.price_per_l != null ? sel : null;

  return (
    <div data-ethanol-type className={className}>
      <label htmlFor={selectId} className="block text-caption mb-1" style={{ color: COLORS.ink }}>{t("calc.ethanolType.label")}</label>
      <select id={selectId} data-ethanol-select value={sel?.id || (adding ? ADD : "")} disabled={types === null}
        onChange={(e) => { if (e.target.value === ADD) { setAdding(true); setNewName(""); } else choose((types || []).find((x) => x.id === e.target.value) || null); }}
        className={field} style={style}>
        <option value="" disabled hidden>{types === null ? "…" : ""}</option>
        {(types || []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        <option value={ADD}>{t("calc.ethanolType.addType")}</option>
      </select>
      {adding && (
        <form onSubmit={submitName} className="mt-2 flex flex-wrap items-end gap-2">
          <label className="flex-1 min-w-[10rem]">
            <span className="block text-caption mb-1" style={{ color: COLORS.inkSoft }}>{t("calc.ethanolType.nameLabel")}</span>
            <input autoFocus dir="auto" maxLength={60} value={newName} placeholder={t("calc.ethanolType.namePlaceholder")}
              onChange={(e) => setNewName(e.target.value)} className={field} style={style} />
          </label>
          <button type="submit" disabled={!newName.trim()} className="kx-primary px-3 min-h-[44px] text-sm font-semibold rounded">{t("calc.ethanolType.add")}</button>
          <button type="button" onClick={() => setAdding(false)} className="min-h-[44px] px-2 text-sm underline" style={{ color: COLORS.inkSoft }}>{t("calc.ethanolType.cancel")}</button>
        </form>
      )}
      <div className="mt-2">
        <label htmlFor={priceId} className="block text-caption mb-1" style={{ color: COLORS.ink }}>{priceLabel || t("calc.ethanolType.priceLabel")}</label>
        <span className="flex items-center min-h-[48px] rounded border" style={{ borderColor: COLORS.field, background: COLORS.cardHi }}>
          <input id={priceId} data-ethanol-price type="number" inputMode="decimal" min="0" step="0.01" dir="ltr" value={price}
            onChange={(e) => { onPrice(e.target.value); setTyped(true); setSave(null); }}
            onBlur={savePrice} placeholder="—"
            className="flex-1 min-w-0 px-3 text-lg bg-transparent tabular-nums outline-none" style={{ color: COLORS.ink }} />
          {unit && <span className="px-3 text-xs whitespace-nowrap" style={{ color: COLORS.dim }}>{unit}</span>}
        </span>
      </div>
      {save && (
        <SaveState state={save.state} className="mt-1 text-xs">
          {save.state === "failed" ? t("calc.ethanolType.failed") : t("calc.ethanolType.savedFor", { name: save.name })}
        </SaveState>
      )}
      {!save && savedPrice && (
        <p className="mt-1 text-xs" style={{ color: COLORS.dim }}>{t("calc.ethanolType.savedPrice", { name: savedPrice.name, price: fmt2(Number(savedPrice.price_per_l)) })}</p>
      )}
    </div>
  );
}
