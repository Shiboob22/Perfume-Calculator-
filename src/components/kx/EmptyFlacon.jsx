import React, { useId } from "react";

// An empty state's drawing: an outlined flacon that fills to a meniscus once,
// then stays still (motion A7, Full only). Drawn filled where nothing moves.
// Decorative: the empty state's words say what to do next.
export default function EmptyFlacon({ className = "" }) {
  const clip = `kx-ef-${useId().replace(/:/g, "")}`;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 48 64" width="48" height="64" className={`kx-empty-flacon block ${className}`}>
      <defs>
        <clipPath id={clip}><rect x="9" y="20" width="30" height="38" rx="5" /></clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <g className="kx-empty-flacon-fill">
          <rect x="9" y="34" width="30" height="24" fill="var(--c-amber)" opacity="0.55" />
          <ellipse cx="24" cy="34" rx="15" ry="1.6" fill="var(--c-amber)" />
        </g>
      </g>
      <rect x="9" y="20" width="30" height="38" rx="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="19" y="13" width="10" height="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="17" y="6" width="14" height="7" rx="1.5" fill="currentColor" />
    </svg>
  );
}
