import React, { useEffect, useState } from "react";
import { Link } from "../motion";
import { useI18n } from "../i18n/I18nProvider";
import { localePath } from "./meta";
import { flagOn } from "../lib/flags";
import { Photo } from "./Imagery";

// The seven rooms, in the order the home page shows them, grouped by what you
// do there. `flag` rooms show only when their flag is on; `lib` is a public
// page (locale prefix, public router); the rest are app rooms (full page load).
export const ROOMS = [
  { id: "bench", group: "make", href: "/bench", photo: "kitchen-room-bench" },
  { id: "journal", group: "make", href: "/journal", photo: "kitchen-journal" },
  { id: "wardrobe", group: "wear", href: "/wardrobe", flag: "wardrobe", photo: "kitchen-room-wardrobe" },
  { id: "library", group: "know", href: "/library", lib: true, photo: "kitchen-room-library" },
  { id: "atlas", group: "know", href: "/atlas", flag: "atlas", photo: "kitchen-room-atlas" },
  { id: "nose", group: "know", href: "/nose", flag: "nose", photo: "kitchen-room-nose" },
  { id: "salon", group: "share", href: "/salon", flag: "salon", photo: "kitchen-room-salon", pill: true },
];

/** The home page's rooms, `#rooms`: one tile per open room, each a link, its name in both languages. `strip`: one row of photo tiles that scrolls sideways (the photo-led home). */
export default function RoomsGrid({ labelledBy, strip = false }) {
  const { t, locale } = useI18n();
  const other = locale === "ar" ? "en" : "ar";
  // Build flags in the prerender and the first render; flags set on this device after (no hydration mismatch).
  const [device, setDevice] = useState(false);
  useEffect(() => setDevice(true), []);
  const open = (r) => !r.flag || flagOn(r.flag, device ? undefined : { storage: null });
  const k = (room, key) => t(`site.compounding.rooms.${room.id}.${key}`);
  return (
    <nav id="rooms" aria-labelledby={labelledBy} className="scroll-mt-8">
      <ul className={strip ? "k-rooms-strip" : "k-rooms"}>
        {ROOMS.filter(open).map((room) => {
          const body = (
            <>
              <Photo name={room.photo} ratio={strip ? "auto" : "2 / 1"} sizes={strip ? "(min-width: 640px) 480px, 86vw" : "(min-width: 1024px) 24vw, (min-width: 640px) 46vw, 92vw"} className="k-room-photo" />
              <span className="k-room-group">{t(`site.compounding.rooms.groups.${room.group}`)}</span>
              <span className="k-room-name">
                {k(room, "name")}
                <span lang={other} dir={other === "ar" ? "rtl" : "ltr"}>{k(room, "other")}</span>
              </span>
              <span>{k(room, "line")}</span>
              {room.pill && <span className="k-room-pill">{k(room, "pill")}</span>}
            </>
          );
          return (
            <li key={room.id} data-room={room.id}>
              {room.lib
                ? <Link to={localePath(locale, room.href)} className="k-room-tile">{body}</Link>
                : <a href={room.href} className="k-room-tile">{body}</a>}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Four short reasons under the hero. */
export function TrustStrip() {
  const { t } = useI18n();
  return (
    <div className="k-trust">
      <ul aria-label={t("site.home.trustLabel")} className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-14">
        {(t.raw("site.home.trust") || []).map((line) => <li key={line}>{line}</li>)}
      </ul>
    </div>
  );
}

/** "Free to start." beside a primary button. */
export const FreeToStart = () => {
  const { t } = useI18n();
  return <strong data-free className="font-semibold">{t("site.home.free")}</strong>;
};
