import { INKS } from "../brand-tokens.js";

// Path data from the supplied Primary and Small-Cut SVGs. The level scales
// from the same cup floor and the k translates with the liquid surface.
const MASTER = {
  level: "M15 73 H99 V83 H24 A9 9 0 0 1 15 74 Z",
  cup: "M104 88 H24 A14 14 0 0 1 10 74 V64",
  kaf: "M5 65.5 H15 V53.5 L5 58.5 Z M99 93 H109 L111 3 L95 9 Z",
  stroke: 10,
  bottom: 83,
  originalHeight: 10,
};

const SMALL = {
  level: "M18 68 H96 V80 H24 A6 6 0 0 1 18 74 Z",
  cup: "M104 88 H26 A14 14 0 0 1 12 74 V70",
  kaf: "M4 71.5 H20 V53.5 L4 61.5 Z M96 96 H112 L114 5 L92 14 Z",
  stroke: 16,
  bottom: 80,
  originalHeight: 12,
};

const LETTER = "M0 0V-44H9.93V-20.68Q12.07 -21.81 13.61 -23.26Q15.15 -24.7 16.22 -26.37Q17.29 -28.03 17.95 -29.76Q18.61 -31.49 19.05 -33.19H30.74Q30.05 -30.67 28.76 -28.32Q27.47 -25.96 25.58 -23.92Q23.7 -21.87 21.21 -20.24Q18.73 -18.61 15.71 -17.54V-17.03Q19.61 -17.66 22.09 -17.19Q24.58 -16.72 26.02 -15.43Q27.47 -14.14 28.25 -12.19Q29.04 -10.25 29.48 -7.86L30.93 0H19.93L19.23 -5.53Q18.98 -7.54 18.54 -9.3Q18.1 -11.06 16.85 -12.16Q15.59 -13.26 12.89 -13.26H9.93V0Z";

export function strengthMarkGeometry(strength = 20, width = 44) {
  const parsed = strength == null || strength === "" ? 20 : Number(strength);
  const percent = Number.isFinite(parsed) ? Math.min(30, Math.max(0, parsed)) : 20;
  const size = Number.isFinite(width) && width > 0 ? width : 44;
  const shape = size <= 48 ? SMALL : MASTER;
  const level = percent / 2; // The fraction of a strength multiplied by 50 SVG units.
  return { percent, level, size, shape, scale: level / shape.originalHeight, letter: LETTER };
}

/** Static markup for shared HTML recipes and exported cards. */
export function strengthMarkSvg(strength, width) {
  const { percent, level, size, shape, scale, letter } = strengthMarkGeometry(strength, width);
  return `<svg xmlns="http://www.w3.org/2000/svg" class="k-strength-mark" width="${size}" height="${size * 5 / 6}" viewBox="0 0 120 100" aria-hidden="true" focusable="false" data-strength="${percent}" data-level-height="${level}">
    <g transform="translate(0 ${shape.bottom})">
      <g class="k-mark-level" transform="scale(1 ${scale})" style="--k-mark-scale:${scale}">
        <path transform="translate(0 ${-shape.bottom})" d="${shape.level}" fill="${INKS.tomato}" />
      </g>
    </g>
    <path class="k-mark-cup" d="${shape.cup}" fill="none" stroke="${INKS.cobalt}" stroke-width="${shape.stroke}" stroke-linejoin="round" />
    <path class="k-mark-kaf" d="${shape.kaf}" fill="${INKS.cobalt}" />
    <g transform="translate(42 ${shape.bottom})">
      <path class="k-mark-letter" transform="translate(0 ${-level})" style="--k-mark-rise:${-level}px" d="${letter}" fill="${INKS.ink}" />
    </g>
  </svg>`;
}
