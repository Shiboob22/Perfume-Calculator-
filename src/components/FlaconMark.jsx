import React from "react";
import { COLORS } from "../lib/theme";
import KyphiraLogo from "./kx/KyphiraLogo";

export default function FlaconMark({ size = 34, color = COLORS.ink }) {
  return <KyphiraLogo height={Math.round(size / 1.2)} reversed={color === COLORS.onInk} />;
}

export function BrandMark({ tagline = true, locale = "en", sub, signature, height = 22 }) {
  return (
    <span className="kyphira-lockup inline-flex flex-col leading-none">
      <KyphiraLogo form={locale === "ar" ? "arabic-first" : "horizontal"} height={height} />
      {tagline && <span className="kyphira-lockup-caption mt-0.5">{sub}</span>}
      {tagline && signature && <span className="kyphira-lockup-credit" style={{ color: COLORS.dim }}>{signature}</span>}
    </span>
  );
}
