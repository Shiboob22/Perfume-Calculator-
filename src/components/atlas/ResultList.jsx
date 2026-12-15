import React from "react";
import { COLORS } from "../../lib/theme";
import { useI18n } from "../../i18n/I18nProvider";
import { fragranceHref } from "../../lib/atlas/entities";
import { pageCount } from "../../lib/atlas/filters";
import Button from "../kx/Button";
import FragranceCard from "../kx/FragranceCard";
import { Stagger } from "../../motion";

// Search results (also used for an entity's fragrances): a link, a line of
// facts, the first accords, and previous/next. The name travels to the
// fragrance page it opens (motion M2).
export function ResultRow({ f, accord, ...rest }) {
  const { t } = useI18n();
  const accords = f.accords ?? [];
  const hit = accord && accords.find((a) => a.trim().toLowerCase() === accord.toLowerCase());
  const shown = accords.slice(0, 3);
  if (hit && !shown.includes(hit)) shown[shown.length - 1] = hit;
  return (
    <FragranceCard {...rest} vt={`frag-${f.id}`} name={f.name} href={fragranceHref(f.id)} accords={shown}
      accordBars={accord !== undefined} matched={hit ? [hit] : []} matchedLabel={hit ? t("atlas.search.matchedAccord", { accord: hit }) : undefined}
      facts={[f.brand, f.year ? String(f.year) : null, f.tier ? t(`families.${f.tier}.label`) : null]} />
  );
}

export default function ResultList({ rows, total, page, onPage, accord }) {
  const { t } = useI18n();
  const pages = pageCount(total);
  return (
    <>
      <p role="status" className="text-sm mb-3 font-mono tabular-nums" style={{ color: COLORS.inkSoft }}>
        {total === 1 ? t("atlas.search.resultsOne") : t("atlas.search.results", { count: total })}
      </p>
      <Stagger as="ul" eager key={rows.map((f) => f.id).join(",")} className="grid gap-3 list-none p-0 m-0">{rows.map((f) => <ResultRow key={f.id} f={f} accord={accord} />)}</Stagger>
      {pages > 1 && (
        <nav aria-label={t("atlas.search.page", { page, pages })} className="flex items-center justify-between gap-3 mt-6">
          <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>{t("atlas.search.prev")}</Button>
          <span className="text-sm font-mono tabular-nums" style={{ color: COLORS.inkSoft }}>{t("atlas.search.page", { page, pages })}</span>
          <Button variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>{t("atlas.search.next")}</Button>
        </nav>
      )}
    </>
  );
}
