import React from "react";
import { COLORS, TYPE } from "../../lib/theme";
import { TextReveal } from "../../motion";
import { useI18n } from "../../i18n/I18nProvider";

export function OtherRoomName({ room, className = "" }) {
  const { t, locale } = useI18n();
  const other = locale === "ar" ? "en" : "ar";
  return <bdi data-room-other lang={other} dir={other === "ar" ? "rtl" : "ltr"}
    className={className} style={{ color: COLORS.inkSoft }}>{t(`site.compounding.rooms.${room}.other`)}</bdi>;
}

// The head of a room (board: "II · The Wardrobe", then the room's line in the
// display face). The numeral is LTR in both languages. The h1 is always a real
// heading naming the room or its title; what differs is how it is drawn:
//   headline given: the h1 is the room's name as a caption, the headline is
//     the large line (a count, "12 bottles.");
//   title given:    a caption names the room, the h1 is the large title;
//   neither:        the numeral, then the room's name as the large h1.
// Tools and pages that are not rooms (Inventory, Labels, Account…) pass no
// numeral: just the large h1 and the rule (audit M4). `headingRef` makes the
// h1 a focus target (tabIndex -1) for pages that move focus to their title.
export default function RoomHeader({ numeral, room, shareRoom = room, name, title, headline, headingRef, mark, children, compact = false, className = "" }) {
  const size = compact ? "text-[1.875rem] sm:text-[clamp(2.25rem,5vw,3.5rem)] lg:text-[2.5rem]" : "text-[clamp(2.25rem,5vw,3.5rem)]";
  const big = `k-room-title font-serif font-light ${size} leading-[1.1] rtl:leading-[1.5] tracking-[-0.01em] rtl:tracking-normal`;
  const cap = "uppercase tracking-[0.14em] rtl:tracking-normal text-xs font-normal";
  const num = (
    <span aria-hidden="true" dir="ltr" className={`${TYPE.numeral} text-lg not-italic font-serif`} style={{ color: COLORS.actionText }}>{numeral}</span>
  );
  // A string title rises word by word on mount (whole words: Arabic keeps its joins).
  const share = shareRoom ? `room-${shareRoom}` : undefined;
  const line = (Tag, text, style, carry) => (headingRef && Tag === "h1"
    ? <Tag ref={headingRef} tabIndex={-1} className={`${big} outline-none`} style={style} data-mo-share-to={carry}>{text}</Tag>
    : typeof text === "string"
    ? <TextReveal as={Tag} eager text={text} className={big} style={style} data-mo-share-to={carry} />
    : <Tag className={big} style={style} data-mo-share-to={carry}>{text}</Tag>);
  const row = (inner) => <span className="flex items-baseline gap-3 mb-2" style={{ color: COLORS.dim }}>{numeral && num}{inner}</span>;
  const otherName = room && <p className="text-sm"><OtherRoomName room={room} /></p>;
  const heading = headline ? (
    <>
      <h1 className="m-0">{row(<span className={cap} data-mo-share-to={share}>{name}</span>)}</h1>
      {otherName}
      {line("p", headline, { color: COLORS.ink })}
    </>
  ) : title ? (
    <>
      <p className="m-0">{row(<span className={cap} data-mo-share-to={share}>{name}</span>)}</p>
      {line("h1", title, { color: COLORS.ink })}
      {otherName}
    </>
  ) : (
    <>
      {numeral && row(null)}
      {line("h1", name, { color: COLORS.ink }, share)}
      {otherName}
    </>
  );
  return (
    <header data-room-header={room} className={`mb-6 ${className}`}>
      {mark ? <div className="flex items-center justify-between gap-3"><div className="min-w-0">{heading}</div>{mark}</div> : heading}
      {/* The ink-printed rule under the room's heading (lib/surfaces.js). */}
      <div aria-hidden="true" className="kx-rule mt-3" />
      {children}
    </header>
  );
}
