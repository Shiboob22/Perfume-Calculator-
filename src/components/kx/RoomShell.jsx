import React from "react";
import { Link, Light } from "../../motion";
import { COLORS } from "../../lib/theme";
import { Photo } from "../../site/Imagery";
import RoomHeader from "./RoomHeader";
import RoomBeam from "./RoomBeam";

// The six rooms, in the order the home scene shows them. The beam at the top
// of every room marks which of the six you are standing in.
const ORDER = ["I", "II", "III", "IV", "V", "VI"];

// The page frame for a room (v7, direction A "Weighed"): a ruled beam across
// the top with the current room as the brass pan, then, on wide screens, a
// sticky rail (numeral, name, lead, sections as a vertical scale) beside the
// work. On phones the rail stacks above the work and the sections scroll
// sideways as one row. No data. The light behind the rail is decorative.
//
// `nav` items are { id, label, active, to | onClick }; a `to` renders a link,
// an `onClick` a button, both with aria-current on the active one.
export default function RoomShell({ numeral, room, name, title, headline, lead, notice, figure, action, nav, navLabel, photo, wide = false, light = true, children }) {
  const at = Math.max(0, ORDER.indexOf(numeral));
  return (
    <div className={`relative mx-auto px-4 sm:px-8 pt-6 pb-12 ${wide ? "max-w-6xl" : "max-w-5xl"}`}>
      {light && <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[60svh] overflow-clip pointer-events-none"><Light className="kx-room-light" /></div>}
      <RoomBeam at={at} />
      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
        <div className="lg:sticky lg:top-6 lg:self-start">
          <RoomHeader numeral={numeral} room={room} name={name} title={title} headline={headline} mark={photo && <Photo name={photo} ratio="1 / 1" sizes="4rem" className="w-16 shrink-0 rounded-[var(--k-radius-card)] lg:hidden" />} compact className="k-room-heading">
            {(figure || action) && <div className="mt-3 grid gap-3 justify-items-start">{figure}{action}</div>}
          </RoomHeader>
          {lead && <p className="text-sm max-w-prose" style={{ color: COLORS.inkSoft }}>{lead}</p>}
          {notice}
          {photo && <Photo name={photo} sizes="15rem" ratio="16 / 9" className="mt-5 hidden rounded-[var(--k-radius-card)] lg:block" />}
          {nav && (
            <nav aria-label={navLabel} className="k-room-nav flex gap-2 overflow-x-auto mt-5 mb-6 lg:mb-0 lg:mt-8 lg:flex-col lg:overflow-visible">
              {nav.map((n) => {
                const cls = "k-room-nav-item px-4 text-base min-h-[48px] inline-flex items-center whitespace-nowrap text-start";
                return n.to ? (
                  <Link key={n.id} to={n.to} aria-current={n.active ? "page" : undefined} className={cls}>{n.label}</Link>
                ) : (
                  <button key={n.id} type="button" onClick={n.onClick} aria-current={n.active ? "page" : undefined} className={cls}>{n.label}</button>
                );
              })}
            </nav>
          )}
        </div>
        <div className="min-w-0 mt-6 lg:mt-0">{children}</div>
      </div>
    </div>
  );
}
