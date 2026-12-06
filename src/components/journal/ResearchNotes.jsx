import React, { useEffect, useId, useState } from "react";
import { COLORS } from "../../lib/theme";
import Button from "../kx/Button";
import Field from "../kx/Field";
import ErrorState from "../kx/ErrorState";
import ListSkeleton from "../kx/ListSkeleton";
import { listResearchNotes, addResearchNote, updateResearchNote, deleteResearchNote, tooMany } from "../../lib/researchNotes";

const ABOUT_MAX = 120;
const BODY_MAX = 4000;

// Research notes in the Journal (V2 audit item 3, owner 2026-12-06): notes not
// tied to a batch, Free for everyone. A failed save keeps the words.
export default function ResearchNotes({ t, locale }) {
  const [notes, setNotes] = useState(null); // null while loading
  const [loadError, setLoadError] = useState(false);
  const [editing, setEditing] = useState(null); // a note's id
  const [arming, setArming] = useState(null); // the note a first Delete tap armed

  const load = () => {
    setLoadError(false);
    listResearchNotes().then(setNotes).catch(() => setLoadError(true));
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- load once

  const fmt = (iso) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", numberingSystem: "latn" });
  const remove = async (id) => {
    if (arming !== id) { setArming(id); return; }
    setArming(null);
    const before = notes;
    setNotes((list) => list.filter((n) => n.id !== id));
    try { await deleteResearchNote(id); } catch { setNotes(before); }
  };

  return (
    <section aria-labelledby="research-notes" data-research-notes className="max-w-[46rem]">
      <h2 id="research-notes" className="font-serif text-2xl">{t("journal.notes.title")}</h2>
      <p className="mt-2 max-w-[52ch]" style={{ color: COLORS.inkSoft }}>{t("journal.notes.lead")}</p>
      <NoteForm t={t} className="mt-4" onSave={async (about, body) => {
        const saved = await addResearchNote(about, body);
        setNotes((list) => [saved, ...(list ?? [])]);
      }} />

      {loadError && <ErrorState className="mt-6" text={t("journal.notes.loadFailed")} onRetry={load} />}
      {!loadError && notes === null && <ListSkeleton label={t("app.loading")} rows={3} className="mt-6" />}
      {notes && notes.length === 0 && <p className="mt-6" style={{ color: COLORS.inkSoft }}>{t("journal.notes.empty")}</p>}
      {notes && notes.length > 0 && (
        <ul className="mt-6" style={{ borderTop: `1px solid ${COLORS.line}` }}>
          {notes.map((n) => (
            <li key={n.id} data-research-note className="py-4" style={{ borderBottom: `1px solid ${COLORS.line}` }}>
              {editing === n.id ? (
                <NoteForm t={t} initial={n} onCancel={() => setEditing(null)} onSave={async (about, body) => {
                  const saved = await updateResearchNote(n.id, about, body);
                  setNotes((list) => list.map((x) => (x.id === n.id ? saved : x)));
                  setEditing(null);
                }} />
              ) : (
                <>
                  {n.about && <p dir="auto" className="font-semibold">{n.about}</p>}
                  <p dir="auto" className="mt-1 whitespace-pre-wrap">{n.body}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 text-sm" style={{ color: COLORS.inkSoft }}>
                    <time dateTime={n.created_at}>{fmt(n.created_at)}</time>
                    <button type="button" onClick={() => { setEditing(n.id); setArming(null); }} className="min-h-[44px] underline" style={{ color: COLORS.actionText }}>{t("journal.notes.edit")}</button>
                    <button type="button" onClick={() => remove(n.id)} data-armed={arming === n.id || undefined} className="min-h-[44px] underline" style={{ color: arming === n.id ? COLORS.danger : COLORS.actionText }}>
                      {arming === n.id ? t("journal.notes.confirmDelete") : t("journal.notes.delete")}
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function NoteForm({ t, initial, onSave, onCancel, className = "" }) {
  const id = useId();
  const [about, setAbout] = useState(initial?.about ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!body.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await onSave(about, body);
      if (!initial) { setAbout(""); setBody(""); }
    } catch (err) {
      setError(t(tooMany(err) ? "journal.notes.tooMany" : "journal.notes.saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className={`flex flex-col gap-3 ${className}`} data-note-form>
      <Field label={t("journal.notes.about")} value={about} maxLength={ABOUT_MAX} dir="auto" onChange={(e) => setAbout(e.target.value)} />
      <div>
        <label htmlFor={`${id}-body`} className="block text-sm mb-1.5" style={{ color: COLORS.inkSoft }}>{t("journal.notes.body")}</label>
        <textarea id={`${id}-body`} value={body} maxLength={BODY_MAX} rows={initial ? 4 : 3} dir="auto" required
          onChange={(e) => setBody(e.target.value)} className="w-full px-3.5 py-3 rounded"
          style={{ background: COLORS.cardHi, color: COLORS.ink, border: `1px solid ${COLORS.field}` }} />
      </div>
      {error && <p role="alert" className="text-sm" style={{ color: COLORS.danger }}>{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={busy} disabled={!body.trim()}>{t(initial ? "journal.notes.update" : "journal.notes.save")}</Button>
        {onCancel && <button type="button" onClick={onCancel} className="min-h-[44px] underline" style={{ color: COLORS.actionText }}>{t("journal.notes.cancel")}</button>}
      </div>
    </form>
  );
}
