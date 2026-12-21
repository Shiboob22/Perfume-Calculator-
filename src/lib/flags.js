// Feature flags ("orders": the order queue, /bench/orders) for the rooms that aren't finished (Wardrobe, Atlas, Salon
// and Nose), for the home page's scroll scene ("compounding"), its 3D pour
// hero ("hero3d", needs "compounding" too) and for the
// site-wide motion layer ("motion", src/motion), its GSAP layer in the
// app rooms ("roommotion", needs "motion" too) and the brand photographs
// and films on the public pages ("imagery", src/site/Imagery.jsx), the homepage
// bench sound ("ambient", src/site/Ambient.jsx) and the photo-led home
// redesign ("home2", src/site/home2/Home2.jsx) with its scroll motion
// ("homemotion", needs "home2" and "motion"; src/site/home2/homemotion.css) and the iPhone look of
// the signed-in app on phones ("iosui", src/ios.css, src/lib/iosChrome.js). Off unless
// its flag is on:
//   - at build time: VITE_FLAG_<NAME>=1 (a preview or production build),
//   - or on one device: localStorage "kyphira.flag.<name>" = "1", set by
//     opening any page with ?flag=<name> (and cleared with ?unflag=<name>),
//     so the owner can try a room on a deployed preview without a rebuild.
// A flag only decides what is *shown*. Every room's data is private behind
// row-level security whatever the flag says, so turning one on in the
// browser exposes nothing. Pure: env and storage are passed in for tests.
export const FLAGS = ["wardrobe", "atlas", "salon", "nose", "compounding", "motion", "shop", "hero3d", "orders", "roommotion", "imagery", "ambient", "home2", "homemotion", "iosui"];

// On unless switched off: the order queue (owner, 2026-11-13: switched on in
// code because the connected Vercel account can't reach the team's settings).
// The approved bench sound is the default homepage track. Set the build flag
// for either feature to 0 to turn it off for everyone.
export const ON_BY_DEFAULT = ["orders", "ambient"];

const key = (name) => `kyphira.flag.${name}`;

function deviceStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/** Whether a room is switched on. Unknown names are always off. */
export function flagOn(name, { env = import.meta.env, storage = deviceStorage() } = {}) {
  if (!FLAGS.includes(name)) return false;
  const built = env?.[`VITE_FLAG_${name.toUpperCase()}`];
  if (built === "1") return true;
  if (ON_BY_DEFAULT.includes(name)) return built !== "0";
  try { return storage?.getItem(key(name)) === "1"; } catch { return false; }
}

/** Applies ?flag=<name> / ?unflag=<name> from a URL's query to this device. Returns the names changed. */
export function applyFlagLink(search, storage = deviceStorage()) {
  const params = new URLSearchParams(search);
  const changed = [];
  for (const [param, value] of [["flag", "1"], ["unflag", null]]) {
    for (const name of params.getAll(param)) {
      if (!FLAGS.includes(name)) continue;
      try {
        if (value) storage?.setItem(key(name), value); else storage?.removeItem(key(name));
        changed.push(name);
      } catch { /* private mode: the flag just doesn't stick */ }
    }
  }
  return changed;
}
