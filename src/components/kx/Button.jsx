import React from "react";
import { Magnetic } from "../../motion";

// Primary actions use the same token-backed styles as older call sites.
const VARIANTS = {
  primary: "kx-primary",
  secondary: "bg-transparent text-[var(--c-ink)] border border-[var(--c-ink)] hover:bg-[var(--c-sand)]",
  ghost: "bg-transparent text-[var(--c-ink)] border border-transparent hover:bg-[var(--c-sand)]",
  danger: "bg-transparent text-[var(--c-danger)] border border-[var(--c-danger)] hover:bg-[var(--c-danger-bg)]",
};
const DISABLED = "bg-[var(--c-sand)] text-[var(--c-dim)] border border-transparent cursor-not-allowed";
const SIZES = { md: "min-h-[48px] px-5 text-sm", lg: "min-h-[52px] px-6 text-base" };

// The shared pill action keeps the existing touch targets and focus styles.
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
      className={`kx-button inline-flex items-center justify-center gap-2 font-medium ${variant === "primary" ? "kx-fill" : ""} ${Tag !== "button" ? "mo-press" : ""} ${SIZES[size]} ${off ? DISABLED : VARIANTS[variant]} ${className}`}
      style={style}
      {...rest}
    >
      {children}
    </Root>
  );
}
