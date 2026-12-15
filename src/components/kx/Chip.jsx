import React from "react";
import { Link } from "../../motion";
import { COLORS, choice } from "../../lib/theme";

// A note, accord, family, filter or tag. One look everywhere (Atlas, Nose,
// Wardrobe, Salon). Given `to`, it is a link with a 44 px target; given
// `onToggle`, a toggle button (`pressed` = the app's one selected look,
// `choice()` in theme.js) with an optional `count`; otherwise a label.
// Use the outlined variant for selections that share a screen with a primary action.
export default function Chip({ to, onToggle, pressed = false, count, variant = "default", children, className = "" }) {
  if (to) {
    return (
      <Link to={to} className={`kx-chip mo-press inline-flex items-center min-h-[44px] px-3 text-caption border hover:underline underline-offset-4 ${className}`}
        style={{ borderColor: COLORS.field, color: COLORS.ink }}>{children}</Link>
    );
  }
  if (onToggle) {
    const outlined = variant === "outlined" && pressed;
    return (
      <button type="button" aria-pressed={pressed} onClick={onToggle}
        className={`kx-chip inline-flex items-center gap-2 min-h-[44px] px-3.5 text-sm border ${outlined ? "font-semibold" : ""} ${className}`}
        style={outlined ? { background: COLORS.sand, color: COLORS.actionText, borderColor: COLORS.actionText } : choice(pressed)}>
        {children}
        {count != null && <span className="font-mono text-xs tabular-nums" style={{ color: pressed && !outlined ? COLORS.onAmber : COLORS.dim }}>{count}</span>}
      </button>
    );
  }
  return (
    <span className={`kx-chip inline-flex items-center px-2.5 py-1 text-caption border ${className}`} style={{ borderColor: COLORS.line, color: COLORS.inkSoft }}>{children}</span>
  );
}
