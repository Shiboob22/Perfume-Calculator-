import { useEffect, useState } from "react";
import { flagOn } from "../../lib/flags";

// Whether the home page shows the scroll scene. The first render (and the
// prerender) reads the build flag only, so the HTML never differs between
// server and browser; a device flag (?flag=compounding) switches it on after
// hydration.
export function useBuildFlag(name) {
  const [on, setOn] = useState(() => flagOn(name, { storage: null }));
  useEffect(() => { if (!on && flagOn(name)) setOn(true); }, [on, name]);
  return on;
}

export const useCompounding = () => useBuildFlag("compounding");
