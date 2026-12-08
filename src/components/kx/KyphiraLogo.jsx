import React from "react";

const dimensions = {
  symbol: 120 / 100,
  horizontal: 417.7 / 112,
  "arabic-first": 394.2 / 112,
  stacked: 161.6 / 212,
};

export default function KyphiraLogo({ form = "symbol", height = 40, title, reversed = false }) {
  const width = Math.round(height * dimensions[form]);
  const base = `/brand/kyphira-${form}`;
  const smallCut = form === "symbol" && width <= 48 ? "-small" : "";

  return (
    <img
      alt={title || ""}
      className="kyphira-logo"
      width={width}
      height={height}
      src={reversed ? `${base}-reversed.svg` : `${base}${smallCut}.svg`}
      style={{ "--logo-reversed": `url("${base}-reversed.svg")` }}
    />
  );
}
