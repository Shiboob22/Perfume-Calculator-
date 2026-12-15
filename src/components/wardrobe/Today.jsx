import React, { useEffect, useMemo, useRef, useState } from "react";
import { COLORS } from "../../lib/theme";
import { useI18n } from "../../i18n/I18nProvider";
import { logWear } from "../../lib/wardrobeApi";
import { OCCASIONS, TIMES } from "../../lib/wardrobe/framework";
import { sprayAdvice, suggest, wearable } from "../../lib/wardrobe/suggest";
import { reasonText } from "../../lib/wardrobe/reasons";
import { wearRow } from "../../lib/wardrobe/validate";
import Button from "../kx/Button";
import { Reveal, splitWords } from "../../motion";
import { useSceneCtx } from "../../motion/gsap/index.js";
import { answerWords } from "./scene.js";
import Confirm from "../kx/Confirm";
import Field from "../kx/Field";
import Notice from "../kx/Notice";
import Chip from "../kx/Chip";
import Stepper from "../kx/Stepper";
import { SelectField, inputClass, inputStyle } from "./ui";

// What to wear today: the picker's ranked bottles with their reasons, and a
// quick "wore this" log that records the occasion, time and temperature you
// chose. Everything the picker says is explained; none of it is health advice.
export default function Today({ bottles, wear, today, onLogged, logRequested, clearLogRequest }) {
  const { t } = useI18n();
  const [temp, setTemp] = useState("");
  const [time, setTime] = useState("");
  const [occasion, setOccasion] = useState("");
  const [logging, setLogging] = useState(null);
  const [sprays, setSprays] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const pickable = useMemo(() => wearable(bottles), [bottles]);
  const pickedBottle = logging?.fromPicker ? pickable.find((b) => b.id === logging.id) : null;
  const ranked = useMemo(
    () => suggest(bottles, wear, { tempC: temp === "" ? undefined : Number(temp), time: time || undefined, occasion: occasion || undefined, today }),
    [bottles, wear, temp, time, occasion, today],
  );
  const top = ranked.slice(0, 3);
  const wornToday = new Set(wear.filter((w) => w.worn_on === today).map((w) => w.bottle_id));
  const rootRef = useRef(null);
  const picker = useRef(null);
  const pickerField = useRef(null);
  const scene = useSceneCtx(rootRef);
  const answerId = top[0]?.bottle.id;
  const lastAnswer = useRef(answerId);
  // The answer's words rise in when a choice changes it, never on first mount.
  useEffect(() => {
    if (lastAnswer.current === answerId) return;
    lastAnswer.current = answerId;
    const words = rootRef.current?.querySelectorAll("[data-word]");
    if (scene && words?.length) scene.add(() => answerWords(scene, words));
  }, [answerId, scene]);
  useEffect(() => {
    if (!logRequested || !picker.current) return;
    picker.current.open = true;
    pickerField.current?.focus();
    clearLogRequest(false);
  }, [logRequested, clearLogRequest]);
  const advice = sprayAdvice(temp === "" ? undefined : Number(temp));
  const openLog = (id, fromPicker = false) => {
    setLogging({ id, fromPicker });
    setStatus("");
    setError("");
  };

  async function save(bottle) {
    const checked = wearRow({ bottle_id: bottle.id, worn_on: today, occasion, time_of_day: time, temp_c: temp, sprays, note }, today);
    if (checked.errors) return setError(t("wardrobe.collection.checkFields", { fields: checked.errors.map((f) => t(`wardrobe.fields.${f}`)).join(", ") }));
    setError(""); setBusy(true);
    try {
      const saved = await logWear(checked.row);
      onLogged(saved);
      setStatus(t("wardrobe.today.saved", { name: bottle.name }));
      setLogging(null); setSprays(""); setNote("");
    } catch {
      setError(t("wardrobe.today.saveFailed"));
    } finally {
      setBusy(false);
    }
  }

  const logForm = (bottle) => (
    <form onSubmit={(e) => { e.preventDefault(); save(bottle); }} noValidate className="grid gap-3 mt-3 p-4" style={{ background: COLORS.sand, border: `1px solid ${COLORS.line}` }}>
      <Field label={t("wardrobe.today.sprays")} mono inputMode="numeric" value={sprays} onChange={(e) => setSprays(e.target.value)} dir="ltr" />
      <div>
        <label htmlFor={`wear-note-${bottle.id}`} className="block text-sm mb-1.5" style={{ color: COLORS.inkSoft }}>{t("wardrobe.today.noteField")}</label>
        <textarea dir="auto" id={`wear-note-${bottle.id}`} rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={`${inputClass} py-2`} style={inputStyle} />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={busy}>{t("wardrobe.today.save")}</Button>
        <Button variant="ghost" onClick={() => { setLogging(null); setError(""); }}>{t("wardrobe.today.cancel")}</Button>
      </div>
    </form>
  );

  if (bottles.filter((b) => b.status !== "wishlist").length === 0) {
    return (
      <section aria-labelledby="today-h">
        <h2 id="today-h" className="k-room-section-title text-2xl mb-3" style={{ color: COLORS.ink }}>{t("wardrobe.today.title")}</h2>
        <div className="p-6 text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}` }}>
          <p className="text-sm mb-4 max-w-md mx-auto" style={{ color: COLORS.inkSoft }}>{t("wardrobe.today.empty")}</p>
        </div>
      </section>
    );
  }

  return (
    <section ref={rootRef} aria-labelledby="today-h">
      <h2 id="today-h" className="k-room-section-title text-2xl mb-1" style={{ color: COLORS.ink }}>{t("wardrobe.today.title")}</h2>
      <p className="text-sm mb-5 max-w-prose" style={{ color: COLORS.inkSoft }}>{t("wardrobe.today.lead")}</p>
      {pickable.length > 0 && (
        <details ref={picker} className="mb-4">
          <summary className="min-h-[44px] cursor-pointer text-sm underline underline-offset-4">{t("wardrobe.today.logWearing")}</summary>
          <SelectField label={t("wardrobe.today.chooseBottle")} value={logging?.fromPicker ? logging.id : ""}
            onChange={(id) => id ? openLog(id, true) : setLogging(null)} selectRef={pickerField}
            options={[{ value: "", label: t("wardrobe.today.any") }, ...pickable.map((b) => ({ value: b.id, label: b.name }))]} />
          {pickedBottle && logForm(pickedBottle)}
        </details>
      )}

      {/* The board's two controls up front: temperature as a stepper, the occasion as chips. Time of day stays folded. */}
      <Stepper label={t("wardrobe.today.temp")} className="max-w-xs" inputId="wear-temp" value={temp} unit="°C"
        decLabel={t("wardrobe.today.tempLess")} incLabel={t("wardrobe.today.tempMore")}
        onType={setTemp} onStep={(dir) => setTemp(String((temp === "" || !Number.isFinite(Number(temp)) ? 22 : Number(temp)) + dir))}
        after={<p className="text-xs mt-1.5" style={{ color: COLORS.dim }}>{t("wardrobe.today.tempHint")}</p>} />
      <div role="group" aria-labelledby="occ-q" className="mt-5">
        <p id="occ-q" className="text-sm mb-2" style={{ color: COLORS.inkSoft }}>{t("wardrobe.today.question")}</p>
        <div className="flex flex-wrap gap-2">
          <Chip onToggle={() => setOccasion("")} pressed={occasion === ""}>{t("wardrobe.today.any")}</Chip>
          {OCCASIONS.map((o) => <Chip key={o.id} onToggle={() => setOccasion(o.id)} pressed={occasion === o.id}>{t(`wardrobe.occasions.${o.id}`)}</Chip>)}
        </div>
      </div>
      <details className="mt-3 mb-6">
        <summary className="inline-flex items-center min-h-[44px] text-sm cursor-pointer underline underline-offset-4" style={{ color: COLORS.inkSoft }}>{t("wardrobe.today.more")}</summary>
        <div className="mt-2 max-w-xs">
          <SelectField label={t("wardrobe.today.time")} value={time} onChange={setTime} options={[{ value: "", label: t("wardrobe.today.any") }, ...TIMES.map((x) => ({ value: x, label: t(`wardrobe.times.${x}`) }))]} />
        </div>
      </details>

      {top.length === 0 ? (
        <p className="text-sm" style={{ color: COLORS.inkSoft }}>{t("wardrobe.today.none")}</p>
      ) : (
        <>
          {/* One answer, large; the next two quieter beneath it. */}
          {top.slice(0, 1).map((r) => (
            <Reveal as="article" eager from="down" key={r.bottle.id} aria-labelledby="today-answer" className="k-room-panel p-6">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm" style={{ color: COLORS.dim }}>{t("wardrobe.today.picks")}</p>
                <span className="font-mono tabular-nums text-xs" dir="ltr" style={{ color: COLORS.dim }}>{t("wardrobe.today.score", { score: r.score.toFixed(1) })}</span>
              </div>
              <h3 id="today-answer" className="font-serif text-3xl sm:text-4xl mt-1" style={{ color: COLORS.ink }}>
                {scene ? (
                  <>
                    <span className="sr-only">{r.bottle.name}</span>
                    <span aria-hidden="true">
                      {splitWords(r.bottle.name).map((w, i) => <React.Fragment key={i}>{i > 0 && " "}<span data-word className="inline-block">{w}</span></React.Fragment>)}
                    </span>
                  </>
                ) : r.bottle.name}
              </h3>
              <ul className="mt-3 grid gap-1 text-sm list-disc ps-5" style={{ color: COLORS.inkSoft }}>
                {r.reasons.map((x) => <li key={x.key + (x.cluster ?? x.band ?? x.time ?? "")}>{reasonText(t, x, { occasion })}</li>)}
              </ul>
              {logging?.id === r.bottle.id && !logging.fromPicker ? logForm(r.bottle) : (
                <div className="mt-4">
                  <Button size="lg" variant="secondary" onClick={() => openLog(r.bottle.id)}
                    aria-label={t("wardrobe.today.wearOf", { name: r.bottle.name })}>
                    {wornToday.has(r.bottle.id) ? t("wardrobe.today.wornToday") : t("wardrobe.today.wore")}
                  </Button>
                </div>
              )}
            </Reveal>
          ))}
          {top.length > 1 && (
            <>
              <h3 className="text-sm mt-6 mb-1" style={{ color: COLORS.dim }}>{t("wardrobe.today.alternatives")}</h3>
              <ol className="list-none p-0 m-0">
                {top.slice(1).map((r) => (
                  <li key={r.bottle.id} className="py-3" style={{ borderBottom: `1px solid ${COLORS.line}` }}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="font-serif text-xl" style={{ color: COLORS.ink }}>{r.bottle.name}</h4>
                        {r.reasons[0] && <p className="text-sm" style={{ color: COLORS.inkSoft }}>{reasonText(t, r.reasons[0], { occasion })}</p>}
                      </div>
                      {(logging?.id !== r.bottle.id || logging.fromPicker) && (
                        <Button variant="secondary" onClick={() => openLog(r.bottle.id)}
                          aria-label={t("wardrobe.today.wearOf", { name: r.bottle.name })}>
                          {wornToday.has(r.bottle.id) ? t("wardrobe.today.wornToday") : t("wardrobe.today.wore")}
                        </Button>
                      )}
                    </div>
                    {logging?.id === r.bottle.id && !logging.fromPicker && logForm(r.bottle)}
                  </li>
                ))}
              </ol>
            </>
          )}
        </>
      )}

      <Notice tone="info" className="mt-6">
        {t(`wardrobe.spray.${advice}`)}
      </Notice>


      <Confirm className="mt-4">{status}</Confirm>
      {error && <p role="alert" className="text-sm mt-2" style={{ color: COLORS.danger }}>{error}</p>}
      <p className="text-xs mt-6" style={{ color: COLORS.dim }}>{t("wardrobe.today.note")}</p>
    </section>
  );
}
