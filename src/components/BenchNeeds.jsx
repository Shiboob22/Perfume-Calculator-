import React, { useEffect, useState } from "react";
import { Link } from "../motion";
import { COLORS } from "../lib/theme";
import { useI18n } from "../i18n/I18nProvider";
import { useEntitlements } from "../lib/useEntitlements";
import { can } from "../lib/entitlements";
import { listInventory, listSupplies, supplyLow } from "../lib/fragranceApi";
import { tabPath } from "../routes";
import { IconNotebook, IconShelf } from "./icons";

// "Needs you" (V2 audit item 2, owner 2026-12-06): two more short lines in the
// Bench's row, shown only when they have something to say.
const rowBox = "flex items-center justify-between gap-3 min-h-[48px] py-2 border-b text-sm";

// The same count as the Journal tab's badge (App's notesDue), so the two agree.
export function NotesDueLine({ count }) {
  const { t } = useI18n();
  if (!count) return null;
  return (
    <Link to="/journal" data-bench-notes className={rowBox} style={{ borderColor: COLORS.line, color: COLORS.ink }}>
      <span className="flex items-center gap-2"><IconNotebook size={18} /><span>{t("calc.needs.notesTitle")}</span></span>
      <span className="shrink-0 tabular-nums" style={{ color: COLORS.inkSoft }}>{t("calc.needs.notes", { count })}</span>
    </Link>
  );
}

// Oils at or below the warning the owner set in Inventory (Pro).
export function LowStockLine() {
  const { t } = useI18n();
  const entitlements = useEntitlements();
  const pro = entitlements.loaded && can(entitlements, "inventory");
  const [low, setLow] = useState([]);

  useEffect(() => {
    if (!pro) return;
    let live = true;
    // Oils and supplies load apart, so one failing still shows the other.
    const oils = listInventory()
      .then((rows) => rows.filter((r) => r.stock_g <= r.low_stock_threshold_g).map((r) => r.fragrances?.name || ""))
      .catch(() => []);
    const supplies = listSupplies().then((rows) => rows.filter(supplyLow).map((s) => s.name)).catch(() => []);
    Promise.all([oils, supplies]).then(([a, b]) => { if (live) setLow([...a, ...b]); });
    return () => { live = false; };
  }, [pro]);

  if (!pro || low.length === 0) return null;
  const names = low.map((n) => n || t("journal.unnamed")).join(", ");
  return (
    <Link to={tabPath("inventory")} data-bench-low className={rowBox} style={{ borderColor: COLORS.line, color: COLORS.ink }}>
      <span className="flex items-center gap-2 shrink-0"><IconShelf size={18} /><span>{t("calc.needs.lowTitle")}</span></span>
      <span dir="auto" className="min-w-0 truncate" style={{ color: COLORS.inkSoft }}>{names}</span>
    </Link>
  );
}
