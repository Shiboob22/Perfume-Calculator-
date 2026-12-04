// Arrow keys inside a group of single-choice buttons (aria-pressed): move to
// the next or previous one and pick it, as a radio group does. Left and right
// follow the reading direction. Put it on the group's onKeyDown.
export function onChoiceKeys(e) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  const items = [...e.currentTarget.querySelectorAll("button[aria-pressed]:not([disabled])")];
  const at = items.indexOf(document.activeElement);
  if (at < 0) return;
  const rtl = getComputedStyle(e.currentTarget).direction === "rtl" && (e.key === "ArrowLeft" || e.key === "ArrowRight");
  const next = items[(at + (rtl ? -step : step) + items.length) % items.length];
  e.preventDefault();
  next.focus();
  next.click();
}
