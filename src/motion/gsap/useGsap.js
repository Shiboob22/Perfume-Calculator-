import { useEffect, useState } from "react";
import { gsapAllowed, loadGsap, peekGsap } from "./load.js";

/** GSAP once loaded, else null (also null when motion is not allowed). */
export function useGsap() {
  const [mods, setMods] = useState(() => gsapAllowed() ? peekGsap() : null);
  useEffect(() => {
    let live = true;
    const sync = () => {
      if (!gsapAllowed()) { setMods(null); return; }
      loadGsap().then(next => { if (live && next && gsapAllowed()) setMods(next); });
    };
    sync();
    window.addEventListener("mo-env", sync);
    return () => {
      live = false;
      window.removeEventListener("mo-env", sync);
    };
  }, []);
  return mods;
}
