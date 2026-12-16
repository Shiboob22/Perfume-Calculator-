import React, { useEffect, useRef, useState } from "react";
import { COLORS } from "../lib/theme";
import { useI18n } from "../i18n/I18nProvider";
import { errorText } from "../i18n/errorText";
import { editBatch } from "../lib/fragranceApi";
import { useEntitlements } from "../lib/useEntitlements";
import { can } from "../lib/entitlements";
import { actionLink } from "./kx/links";
import { listEthanolTypes } from "../lib/ethanolTypes";
import { fmt2 } from "../lib/calc";

// The record around a logged batch, editable: name, date, lot, who, the
// supplier, the actual pours and notes. Not the recipe (Make again is for
// a different blend). Only changed fields are sent. The yield (0047) is
// filled in after bottling.
const FIELDS = [
  ["fragrance_name", "name", "text"],
  ["blend_date", "date", "date"],
  ["lot", "lot", "text"],
  ["blended_by", "blendedBy", "text"],
  ["oil_type", "supplier", "text"],
  ["actual_oil_g", "actualOil", "number"],
  ["actual_ethanol_g", "actualAlcohol", "number"],
  ["yield_ml", "yield", "number"],
  ["overhead_cost", "overhead", "number"],
  ["wastage_pct", "wastage", "number"],
  // Easy pricing (0051): the oil price and the ethanol type belong to every
  // plan; the two stored prices below are Pro (calculator.advanced), the
  // same gate the API applies.
  ["price_per_gram", "pricePerGram", "number"],
  ["ethanol_type", "ethanolType", "text"],
];
const PRICE_FIELDS_PRO = [
  ["ethanol_price_per_l", "ethanolPricePerL", "number"],
  ["packaging_cost", "packagingCost", "number"],
];

const asText = (v) => (v == null ? "" : String(v));

export default function BatchEdit({ batch, onSaved, onStatus, focusField = "", openNonce = 0 }) {
  const { t } = useI18n();
  const entitlements = useEntitlements();
  const fields = can(entitlements, "calculator.advanced") ? [...FIELDS, ...PRICE_FIELDS_PRO] : FIELDS;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [types, setTypes] = useState([]); // the user's saved ethanol types
  const formRef = useRef(null);

  function start() {
    setForm(Object.fromEntries([...fields.map(([k]) => k), "notes"].map((k) => [k, asText(batch[k])])));
    setError("");
    setOpen(true);
    listEthanolTypes().then(setTypes, () => setTypes([]));
  }

  // Choosing a saved type also fills its price (Pro's field only). The
  // saved types are never written from here.
  function chooseType(name) {
    const type = types.find((x) => x.name === name);
    const next = { ...form, ethanol_type: name };
    if ("ethanol_price_per_l" in form && type?.price_per_l != null) next.ethanol_price_per_l = String(type.price_per_l);
    setForm(next);
  }

  // The Journal's "Add prices…" line opens the form on the first price.
  useEffect(() => { if (openNonce > 0) start(); }, [openNonce]); // eslint-disable-line react-hooks/exhaustive-deps -- start reads the batch as it is
  useEffect(() => {
    if (!open || !focusField) return;
    const el = formRef.current?.querySelector(`[name="${focusField}"]`);
    el?.focus();
    el?.select?.();
  }, [open, focusField]);

  async function save(e) {
    e.preventDefault();
    const edit = Object.fromEntries(Object.entries(form).filter(([k, v]) => v !== asText(batch[k])));
    if (!Object.keys(edit).length) return setOpen(false);
    setSaving(true);
    setError("");
    try {
      const updated = await editBatch(batch.id, edit);
      onSaved(batch.id, updated);
      onStatus?.(t("batches.edit.saved"));
      setOpen(false);
    } catch (err) {
      setError(errorText(t, err, "batches.edit.failed"));
    }
    setSaving(false);
  }

  if (!open) {
    return (
      <button type="button" onClick={start} className={actionLink} style={{ color: COLORS.actionText }}>
        {t("batches.edit.open")}
      </button>
    );
  }

  const field = "w-full px-3 py-2 text-sm border rounded";
  const fieldStyle = { borderColor: COLORS.field, background: COLORS.cardHi, color: COLORS.ink };
  return (
    <form ref={formRef} onSubmit={save} className="basis-full mt-3 p-4 border rounded grid gap-3 sm:grid-cols-2" style={{ borderColor: COLORS.line, background: COLORS.card }}>
      <h3 className="sm:col-span-2 font-serif text-xl" style={{ color: COLORS.forestDeep }}>{t("batches.edit.title")}</h3>
      {fields.map(([k, label, type]) => (
        <label key={k} className="text-xs grid gap-1" style={{ color: COLORS.inkSoft }}>
          {t(`batches.edit.${label}`)}
          {k === "ethanol_type" ? (
            <select name={k} value={form[k]} onChange={(e) => chooseType(e.target.value)} className={field} style={fieldStyle}>
              <option value="">{t("batches.edit.ethanolNone")}</option>
              {form[k] && !types.some((x) => x.name === form[k]) && <option value={form[k]}>{form[k]}</option>}
              {types.map((x) => (
                <option key={x.id} value={x.name}>
                  {x.price_per_l == null ? x.name : t("batches.edit.ethanolOption", { name: x.name, price: fmt2(Number(x.price_per_l)) })}
                </option>
              ))}
            </select>
          ) : <input name={k} type={type} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })}
            {...(type === "number" ? { inputMode: "decimal", step: "0.01", min: "0", dir: "ltr" } : {})}
            required={k === "fragrance_name" || k === "blend_date"} maxLength={k === "lot" ? 60 : 120}
            className={field} style={fieldStyle} />}
          {k === "blend_date" && <span>{t("batches.edit.dateNote")}</span>}
          {k === "yield_ml" && <span>{t("batches.edit.yieldNote")}</span>}
        </label>
      ))}
      <label className="sm:col-span-2 text-xs grid gap-1" style={{ color: COLORS.inkSoft }}>
        {t("batches.edit.notes")}
        <textarea dir="auto" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={2000} rows={3} className={field} style={fieldStyle} />
      </label>
      <p className="sm:col-span-2 text-xs" style={{ color: COLORS.inkSoft }}>{t("batches.edit.recipeNote")}</p>
      {error && <p role="alert" className="sm:col-span-2 text-xs" style={{ color: COLORS.danger }}>{error}</p>}
      <div className="sm:col-span-2 flex gap-3">
        <button type="submit" disabled={saving} className="kx-primary px-4 py-2 text-sm font-semibold rounded">
          {saving ? t("batches.edit.saving") : t("batches.edit.save")}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-sm underline" style={{ color: COLORS.inkSoft }}>
          {t("batches.edit.cancel")}
        </button>
      </div>
    </form>
  );
}
