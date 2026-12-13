import React from "react";
import { COLORS } from "../../lib/theme";

// A saved rating, drawn the way the Journal prints one: five dots, filled to
// the score. Every room shows a rating this way (the Journal's notes, the
// batch's check-ins, a Salon review) instead of stars. The dots are
// decorative; the caller passes the accessible name for its own wording.
export default function RatingMark({ value = 0, label = "", className = "" }) {
  const n = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  if (!n) return null;
  return (
    <span dir="ltr" role="img" aria-label={label || undefined} className={`inline-block ${className}`} style={{ color: COLORS.actionText }}>
      <span aria-hidden="true">{"●".repeat(n) + "○".repeat(5 - n)}</span>
    </span>
  );
}
