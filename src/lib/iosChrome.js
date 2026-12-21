import { useLayoutEffect } from "react";
import { flagOn } from "./flags";

// The iPhone look of the signed-in app on phones (flag "iosui"; src/ios.css).
// The look itself is CSS under html[data-ios]; this file does the four things CSS
// cannot: reach the notch and home indicator (viewport-fit=cover), tell Safari the
// page colour, show the room's title in the header once its large title scrolls
// away, and close a sheet by dragging it down.

/** The viewport meta's content with viewport-fit=cover (the safe-area insets read 0 without it). */
export function withViewportFit(content) {
  const rest = String(content ?? "").split(",").map((s) => s.trim()).filter((s) => s && !s.startsWith("viewport-fit"));
  return [...rest, "viewport-fit=cover"].join(", ");
}

/** The element a room shows as its large title (the room header, or Search's label). */
export const LARGE_TITLE = ".k-room-title, label[for='search-input']";

export const iosOn = () => flagOn("iosui");

function meta(name) {
  let m = document.querySelector(`meta[name="${name}"]`);
  if (!m) { m = document.createElement("meta"); m.name = name; m.dataset.ios = ""; document.head.appendChild(m); }
  return m;
}

/** Turns the iPhone look on for as long as the app is mounted. */
export function useIosChrome(on) {
  useLayoutEffect(() => {
    if (!on || typeof document === "undefined") return undefined;
    const root = document.documentElement;
    root.setAttribute("data-ios", "");

    const vp = meta("viewport");
    const vpBefore = vp.getAttribute("content");
    vp.setAttribute("content", withViewportFit(vpBefore));

    const themeColor = meta("theme-color");
    const paint = () => themeColor.setAttribute("content", getComputedStyle(root).getPropertyValue("--c-paper").trim() || "#F5F1E8");
    paint();
    const mo = new MutationObserver(paint);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener?.("change", paint);

    // The large title: when it has scrolled under the header, the header shows its text.
    let target = null;
    let io = null;
    const set = (collapsed, text) => {
      const slot = document.querySelector("[data-ios-title]");
      if (!slot) return;
      if (text != null && slot.textContent !== text) slot.textContent = text;
      slot.toggleAttribute("data-on", collapsed);
    };
    const find = () => {
      const el = document.querySelector(LARGE_TITLE);
      if (el === target) {
        const text = el?.textContent.trim();
        if (el && text !== document.querySelector("[data-ios-title]")?.textContent) set(document.querySelector("[data-ios-title]")?.hasAttribute("data-on") ?? false, text);
        return;
      }
      io?.disconnect();
      target = el;
      if (!el) { set(false, ""); return; }
      set(false, el.textContent.trim());
      io = new IntersectionObserver(([e]) => set(!e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: "-56px 0px 0px 0px" });
      io.observe(el);
    };
    let frame = 0;
    const scan = new MutationObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(find); });
    scan.observe(document.getElementById("root") ?? document.body, { childList: true, subtree: true, characterData: true });
    find();

    return () => {
      root.removeAttribute("data-ios");
      vp.setAttribute("content", vpBefore ?? "");
      themeColor.remove();
      mo.disconnect(); scan.disconnect(); io?.disconnect();
      mq.removeEventListener?.("change", paint);
      cancelAnimationFrame(frame);
    };
  }, [on]);
}

/**
 * Drag a sheet down by its grabber to close it. `grab` is the handle element (touch-action: none),
 * `panel` the element that moves. A short flick or 25 % of the height closes; otherwise it springs back.
 * Returns the cleanup.
 */
export function dragToClose(grab, panel, onClose) {
  if (!grab || !panel) return () => {};
  let y0 = null, t0 = 0, dy = 0;
  const down = (e) => { y0 = e.clientY; t0 = e.timeStamp; dy = 0; grab.setPointerCapture?.(e.pointerId); panel.style.transition = "none"; };
  const move = (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.clientY - y0);
    panel.style.transform = `translateY(${dy}px)`;
  };
  const up = (e) => {
    if (y0 == null) return;
    const fast = dy > 40 && dy / Math.max(e.timeStamp - t0, 1) > 0.5;
    const far = dy > panel.offsetHeight * 0.25;
    y0 = null;
    panel.style.transition = "";
    if (fast || far) { panel.style.transform = ""; onClose(); } else panel.style.transform = "";
  };
  grab.addEventListener("pointerdown", down);
  grab.addEventListener("pointermove", move);
  grab.addEventListener("pointerup", up);
  grab.addEventListener("pointercancel", up);
  return () => {
    grab.removeEventListener("pointerdown", down); grab.removeEventListener("pointermove", move);
    grab.removeEventListener("pointerup", up); grab.removeEventListener("pointercancel", up);
  };
}
