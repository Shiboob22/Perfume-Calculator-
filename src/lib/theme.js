// Semantic roles for both modes. Legacy keys are kept for existing callers.
import { INKS } from "../brand-tokens.js";

const { enamel, hairline, ink, cobalt, tomato, mustard } = INKS;
const raised = INKS["enamel-raised"];
const muted = INKS["ink-muted"];
const warning = INKS["tomato-text"];

const light = {
  paper: enamel,
  ink1: raised,
  card: raised,
  cardHi: "#FFFFFF",
  sand: "#EDE7DB",
  ink,
  inkSoft: ink,
  dim: muted,

  amber: tomato,
  actionText: cobalt,
  amberDeep: warning,
  ember: warning,
  onAmber: "#FFFFFF",
  actionHover: warning,

  oil: tomato,
  mist: raised,
  inkBand: cobalt,
  onInk: enamel,

  line: hairline,
  field: muted,
  focus: cobalt,
  hair: "rgba(35,32,32,0.12)",

  danger: warning,
  dangerBg: raised,
  dangerLine: hairline,

  resin: tomato,
  resinText: cobalt,
  myrrh: mustard,
  myrrhText: warning,
  verdigris: cobalt,
  verdigrisText: cobalt,

  forest: cobalt,
  forestDeep: ink,
  brass: cobalt,
};

const dark = {
  ...light,
  paper: ink,
  ink1: "#302B29",
  card: "#302B29",
  cardHi: "#3C3633",
  sand: "#3C3633",
  ink: enamel,
  inkSoft: hairline,
  dim: hairline,

  actionText: mustard,
  amberDeep: mustard,
  ember: "#FFA892",
  oil: mustard,
  mist: cobalt,

  line: "#776B61",
  field: "#A19383",
  focus: mustard,
  hair: "rgba(245,241,232,0.18)",

  danger: "#FFA892",
  dangerBg: ink,
  dangerLine: "#776B61",

  resin: mustard,
  resinText: mustard,
  myrrh: cobalt,
  myrrhText: "#FFA892",
  verdigris: mustard,
  verdigrisText: mustard,

  forest: mustard,
  forestDeep: enamel,
  brass: mustard,
};

export const PALETTES = { light, dark };

/** CSS custom-property name for a colour key: inkSoft → --c-ink-soft. */
export const cssVar = (key) => `--c-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;

/** { "--c-paper": "#F6F2EA", … } for one palette (used by tailwind.config.js). */
export const paletteVars = (palette) =>
  Object.fromEntries(Object.entries(palette).map(([k, v]) => [cssVar(k), v]));

export const COLORS = Object.fromEntries(Object.keys(light).map((k) => [k, `var(${cssVar(k)})`]));

// Bordered choices and cells use the same selected fill and text roles.
export const choice = (on) => (on
  ? { background: COLORS.amber, color: COLORS.onAmber, borderColor: COLORS.actionText }
  : { background: COLORS.cardHi, color: COLORS.ink, borderColor: COLORS.line });
export const choiceCell = (on) => (on
  ? { background: COLORS.amber, color: COLORS.onAmber, boxShadow: `inset 0 0 0 1px ${COLORS.actionText}` }
  : { background: "transparent", color: COLORS.ink });

// Corner radius by role. Kyphira board: 2 px everywhere (Tailwind `rounded`).
export const SHAPE = {
  control: "rounded",
  panel: "rounded",
  row: "",
  danger: "rounded",
};

// The editorial system: class strings, so prerendered HTML carries them.
export const TYPE = {
  display: "ar-display font-serif k-display leading-[1.02] rtl:leading-[1.3]",
  title: "ar-display font-serif k-heading leading-tight rtl:leading-[1.3]",
  lead: "font-serif text-lg sm:text-xl leading-relaxed",
  runningHead: "running-head text-micro font-sans uppercase",
  label: "text-micro uppercase tracking-[0.15em] rtl:tracking-normal",
  numeral: "font-mono leading-none",
  voice: "font-serif italic",
};

// Motion tokens from the Kyphira board, in ms: fast (hover, focus, chip, press),
// base (tabs, menus, stepper value, scale fills), slow (modals, room changes,
// headline reveals); ambient is 2 s and up (light, smoke, ember breath).
// Two eases: out for anything arriving, in-out for a state changing in place.
// The same numbers are CSS variables in src/index.css. Every animation also
// stops under prefers-reduced-motion.
export const MOTION = { fast: 150, base: 250, slow: 600, ambient: 2000, easeOut: "cubic-bezier(.22,1,.36,1)", easeInOut: "cubic-bezier(.65,0,.35,1)" };

// Frames: 1px ink for primary objects; the offset paper shadow only on the
// hero bench and the recipe card.
export const FRAME = { border: `1px solid ${COLORS.ink}` };
// Light edition only: the board's dark edition has no shadows on UI.
export const OFFSET_SHADOW = "var(--offset-shadow)";

// Blend materials (Bench SaaS): one swatch per material type, the same in
// both editions (decorative, never text; the type is also written out).
export const INGREDIENT_SWATCH = Object.freeze({
  eo: "#9DB07A",
  aroma: "#C9A157",
  absolute: "#8C5426",
  fixative: "#6E6248",
  dpg: "#BFC7C0",
});
