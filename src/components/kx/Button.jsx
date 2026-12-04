import React from "react";
import { Magnetic } from "../../motion";

// Colours as classes, so hover can change them (an inline background would win):
// the primary darkens to actionHover (ink text stays above 4.5:1; opacity
// would lower it), the others take the sand surface.
const VARIANTS = {
  primary: "bg-[var(--c-amber)] text-[var(--c-on-amber)] border border-[var(--c-amber)] hover:bg-[var(--c-action-hover)] hover:border-[var(--c-action-hover)]",
  secondary: "bg-transparent text-[var(--c-ink)] border border-[var(--c-ink)] hover:bg-[var(--c-sand)]",
  ghost: "bg-transparent text-[var(--c-ink)] border border-transparent hover:bg-[var(--c-sand)]",
  danger: "bg-transparent text-[var(--c-danger)] border border-[var(--c-danger)] hover:bg-[var(--c-danger-bg)]",
};
const DISABLED = "bg-[var(--c-sand)] text-[var(--c-dim)] border border-transparent cursor-not-allowed";
const SIZES = { md: "min-h-[48px] px-5 text-sm", lg: "min-h-[52px] px-6 text-base" };

// One button for the whole product. 2 px corners, 48 px target (board: 48 for
// primary actions), focus outline from index.css (text colour on resin fills). `as="a"` renders a link with the same look.
export default function Button({ variant = "primary", size = "md", as: Tag = "button", magnetic = size === "lg" && variant === "primary", loading = false, disabled, className = "", style, children, ...rest }) {
  const off = disabled || loading;
  const Root = magnetic && !off ? Magnetic : Tag;
  return (
    <Root
      {...(magnetic && !off ? { as: Tag } : null)}
      type={Tag === "button" ? rest.type || "button" : undefined}
      disabled={Tag === "button" ? off : undefined}
      aria-disabled={off || undefined}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 font-medium rounded ${variant === "primary" ? "kx-fill" : ""} ${Tag !== "button" ? "mo-press" : ""} ${SIZES[size]} ${off ? DISABLED : VARIANTS[variant]} ${className}`}
      style={style}
      {...rest}
    >
      {children}
    </Root>
  );
}
