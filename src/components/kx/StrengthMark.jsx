import React from "react";
import { strengthMarkGeometry } from "../../lib/strengthMark.js";
import { INKS } from "../../brand-tokens.js";

export default function StrengthMark({ strength, width }) {
  const { percent, level, size, shape, scale, letter } = strengthMarkGeometry(strength, width);
  return (
    <svg className="k-strength-mark shrink-0" width={size} height={size * 5 / 6} viewBox="0 0 120 100"
      aria-hidden="true" focusable="false" data-strength={percent} data-level-height={level}>
      <g transform={`translate(0 ${shape.bottom})`}>
        <g className="k-mark-level" transform={`scale(1 ${scale})`} style={{ "--k-mark-scale": scale }}>
          <path transform={`translate(0 ${-shape.bottom})`} d={shape.level} fill={INKS.tomato} />
        </g>
      </g>
      <path className="k-mark-cup" d={shape.cup} fill="none" stroke={INKS.cobalt} strokeWidth={shape.stroke} strokeLinejoin="round" />
      <path className="k-mark-kaf" d={shape.kaf} fill={INKS.cobalt} />
      <g transform={`translate(42 ${shape.bottom})`}>
        <path className="k-mark-letter" transform={`translate(0 ${-level})`} style={{ "--k-mark-rise": `${-level}px` }} d={letter} fill={INKS.ink} />
      </g>
    </svg>
  );
}
