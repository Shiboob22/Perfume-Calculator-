// Locked identity colours, shared by Tailwind, the HTML head and image generation.
export const INKS = Object.freeze({
  enamel: "#F5F1E8",
  "enamel-raised": "#FBF8F2",
  hairline: "#DDD4C2",
  ink: "#232020",
  "ink-muted": "#5F5852",
  cobalt: "#2A4F86",
  tomato: "#D2462E",
  "tomato-text": "#B23A24",
  mustard: "#E3B23C",
  ready: "#4C7A4F",
});

export const brandColorVars = Object.fromEntries(
  Object.entries(INKS).map(([name, value]) => [`--k-${name}`, value]),
);
