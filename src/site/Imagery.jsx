import React from "react";
import media from "./media.json";

const BASE = "/media/";

/** A photograph: fixed box (no layout shift), lazy unless `priority` (the hero), decorative unless given `alt`. */
export function Photo({ name, alt = "", sizes = "100vw", ratio, className = "", priority = false }) {
  const m = media.photos[name];
  return (
    <picture className={`block overflow-hidden ${className}`} style={{ background: "var(--k-enamel-raised)", aspectRatio: ratio ?? `${m.w} / ${m.h}` }}>
      <source type="image/avif" srcSet={m.widths.map((w) => `${BASE}${name}-${w}.avif ${w}w`).join(", ")} sizes={sizes} />
      <img src={`${BASE}${name}.jpg`} alt={alt} width={m.w} height={m.h} loading={priority ? "eager" : "lazy"} fetchpriority={priority ? "high" : undefined} decoding="async" className="block w-full h-full object-cover" />
    </picture>
  );
}
