import React, { useEffect, useRef, useState } from "react";
import { flagOn } from "../lib/flags";
import { useI18n } from "../i18n/I18nProvider";
import { IconPause, IconPlay } from "../components/icons";

/** The flag: build flag on the first render (same HTML as the prerender), device flag after. */
export function useAmbient() {
  const [on, setOn] = useState(() => flagOn("ambient", { storage: null }));
  useEffect(() => { if (!on && flagOn("ambient")) setOn(true); }, [on]);
  return on;
}

// Listen / Stop for the homepage bench rhythm (src/site/templeSound.js, its own chunk, and the track).
// Plays when autoplay is allowed, or on the first tap or key press anywhere on the page.
// Stop is remembered on the device (STOPPED), and Listen clears it.
// `autoplay={false}` (the photo-led home): silent until Listen is pressed.
// Not offered under Motion Off; silent with the tab hidden (templeSound.js).
const STOPPED = "kyphira.ambientStopped";
// Browsers count a press as a gesture on different events: a mouse on pointerdown, a finger only on pointerup/touchend/click.
const GESTURES = ["pointerdown", "pointerup", "touchend", "click", "keydown"];

export default function Ambient({ autoplay = true }) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false); // not in the prerender: Motion Off is read on the device
  const [playing, setPlaying] = useState(false); // started, and audible (not waiting for a first press)
  const [failed, setFailed] = useState(false);
  const stop = useRef(null);
  const clearStartGesture = useRef(null);
  const ctx = useRef(null);
  const loading = useRef(false);
  const gone = useRef(false);

  const start = async () => {
    if (loading.current || stop.current) return; // never a second copy
    clearStartGesture.current?.();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const session = navigator.audioSession; // iPhone: "playback" is not muted by the ringer switch
    try { if (session) session.type = "playback"; } catch { /* older Safari */ }
    let ac;
    try { ac = new AC({ latencyHint: "playback" }); } catch { ac = new AC(); }
    ctx.current = ac;
    const sync = () => setPlaying(ac.state === "running");
    ac.onstatechange = sync;
    // Until the browser lets sound in, the first press anywhere wakes the context.
    // The button's own press is left to toggle(), or it would wake the sound and then stop it.
    const unlock = (e) => e?.target?.closest?.("[data-ambient]") ? undefined : ac.resume().then(() => {
      if (ac.state === "running") GESTURES.forEach((e) => document.removeEventListener(e, unlock, true));
    }).catch(() => {});
    GESTURES.forEach((e) => document.addEventListener(e, unlock, true));
    unlock();
    loading.current = true;
    try {
      const halt = await (await import("./templeSound.js")).startAmbient(ac, session);
      const end = () => { GESTURES.forEach((e) => document.removeEventListener(e, unlock, true)); ac.onstatechange = null; halt(); };
      if (gone.current) end(); else { stop.current = end; sync(); }
    }
    catch { GESTURES.forEach((e) => document.removeEventListener(e, unlock, true)); ac.close().catch(() => {}); setPlaying(false); setFailed(true); }
    finally { loading.current = false; }
  };

  useEffect(() => {
    gone.current = false; // StrictMode mounts twice in dev: reset on every mount
    const off = document.documentElement.getAttribute("data-mo-level") === "off";
    setShown(!off);
    let stopped = false;
    try { stopped = localStorage.getItem(STOPPED) === "1"; } catch { /* private mode */ }
    if (autoplay && !off && !stopped) {
      if (navigator.userActivation?.hasBeenActive || navigator.getAutoplayPolicy?.("audiocontext") === "allowed") {
        start();
      } else {
        // Creating the audio context can block hydration even when playback would be suspended.
        const onGesture = (event) => {
          if (!event.isTrusted || event.target?.closest?.("[data-ambient]")) return;
          if (event.type === "pointerdown" && event.pointerType !== "mouse") return;
          start();
        };
        GESTURES.forEach((event) => document.addEventListener(event, onGesture, true));
        clearStartGesture.current = () => {
          GESTURES.forEach((event) => document.removeEventListener(event, onGesture, true));
          clearStartGesture.current = null;
        };
      }
    }
    return () => {
      gone.current = true;
      clearStartGesture.current?.();
      stop.current?.();
      stop.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- autoplay is fixed for the page

  const toggle = () => {
    // A failed load is nearly always a page left open across a deploy (its code chunks are gone): load the live release.
    if (failed) { window.location.reload(); return; }
    if (stop.current && playing) {
      stop.current(); stop.current = null; setPlaying(false);
      try { localStorage.setItem(STOPPED, "1"); } catch { /* private mode */ }
      return;
    }
    try { localStorage.removeItem(STOPPED); } catch { /* private mode */ }
    if (stop.current || loading.current) { ctx.current?.resume().catch(() => {}); return; } // waiting for a press: this is it
    start();
  };

  if (!shown) return null;
  return (
    <div className="mt-6">
      <button type="button" onClick={toggle} aria-pressed={playing} data-ambient
        className="inline-flex items-center gap-2 px-4 min-h-[44px] text-sm font-medium mo-press"
        style={{ border: "1px solid currentColor" }}>
        {playing ? <IconPause size={18} /> : <IconPlay size={18} />}
        {t(failed ? "site.ambient.reload" : playing ? "site.ambient.stop" : "site.ambient.listen")}
      </button>
      {failed && <p role="status" data-ambient-failed className="text-sm mt-2">{t("site.ambient.failed")}</p>}
      {/* inherits the band's or scene's text colour: it sits on the cobalt band and the dark film */}
      <p className="text-sm mt-2">{t("site.ambient.hint")}</p>
    </div>
  );
}
