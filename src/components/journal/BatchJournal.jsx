import React, { useState } from "react";
import { COLORS } from "../../lib/theme";
import { useI18n } from "../../i18n/I18nProvider";
import { errorText } from "../../i18n/errorText";
import { deleteCheckIn } from "../../lib/fragranceApi";
import CheckInForm from "./CheckInForm";
import WaitlistButton from "../WaitlistButton";
import RatingMark from "../kx/RatingMark";
import { actionLink, inlineLink } from "../kx/links";

// A batch's own journal, inside its card: what was noted on which rest day,
// and an ad-hoc check-in at any time. Skips are not listed.
export default function BatchJournal({ batch, canAdd = true, onDone, onRemoved, showTitle = true }) {
  const { t } = useI18n();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const entries = (batch.batch_checkins || []).filter((c) => !c.skipped);

  async function remove(id) {
    setError("");
    try {
      await deleteCheckIn(id);
      onRemoved(batch.id, id);
    } catch (e) {
      setError(errorText(t, e, "journal.removeFailed"));
    }
  }

  return (
    <div className="mt-3 pt-3 border-t" style={{ borderColor: COLORS.line }}>
      {entries.length > 0 && (
        <>
          {showTitle && <h4 className="text-sm font-semibold mb-2" style={{ color: COLORS.amberDeep }}>{t("journal.title")}</h4>}
          {/* A small timeline: the rest day in a fixed start column, then the
              rating and the note. */}
          <ul className="text-sm">
            {entries.map((c) => (
              <li key={c.id} className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] gap-3 py-1.5 border-t first:border-t-0" style={{ borderColor: COLORS.line }}>
                <span className="text-xs pt-0.5" style={{ color: COLORS.inkSoft }}>{t("journal.restDay", { day: c.day })}</span>
                <span>
                  {c.rating ? (
                    <RatingMark value={c.rating} label={t("journal.ratingValue", { n: c.rating })} />
                  ) : (
                    <span className="block" aria-label={t("journal.noRating")} style={{ color: COLORS.actionText }}>–</span>
                  )}
                  {c.note && <bdi dir="auto" className="block" style={{ color: COLORS.ink }}>{c.note}</bdi>}
                </span>
                <button type="button" onClick={() => remove(c.id)} className={`${inlineLink} shrink-0`} style={{ color: COLORS.inkSoft }}>
                  {t("journal.remove")}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <p role="alert" className="text-xs mt-1" style={{ color: COLORS.danger }}>{error}</p>}
      {!canAdd ? (
        <div className="mt-2 text-sm" style={{ color: COLORS.inkSoft }}>
          <p>{t("journal.proOnly")}</p>
          <WaitlistButton source="journal.checkins" />
        </div>
      ) : adding ? (
        <CheckInForm batch={batch} onCancel={() => setAdding(false)} onDone={(c, meta) => { setAdding(false); onDone(batch.id, c, meta); }} />
      ) : (
        <button type="button" onClick={() => setAdding(true)} className={`${actionLink} mt-1`} style={{ color: COLORS.actionText }}>
          {t("journal.add")}
        </button>
      )}
    </div>
  );
}
