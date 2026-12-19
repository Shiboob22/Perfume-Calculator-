import React, { useEffect, useState } from "react";
import { COLORS } from "../lib/theme";
import { useI18n } from "../i18n/I18nProvider";

// Light (paper) or dark ground. Follows the system until the reader picks
// one; the choice is kept in localStorage and applied before first paint by
// the inline script in index.html.
const effective = () =>
  document.documentElement.dataset.theme ||
  (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");

export default function ThemeToggle({ className = "", style, compact = false }) {
  const { t } = useI18n();
  const [theme, setTheme] = useState(null); // unknown until mounted (prerendered HTML can't know)
  useEffect(() => setTheme(effective()), []);
  const next = theme === "dark" ? "light" : "dark";
  const choose = () => {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch { /* private mode: still switches for this page */ }
    setTheme(next);
  };
  return (
    <button type="button" onClick={choose} aria-label={t("settings.theme.label")}
      aria-pressed={theme === "dark"}
      className={`text-sm min-h-[44px] px-1 hover:underline underline-offset-4 ${className}`}
      style={{ color: COLORS.inkSoft, ...style }}>
      {compact ? (
        <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d={theme === "dark"
            ? "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0"
            : "M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z"} />
        </svg>
      ) : t(theme === "dark" ? "settings.theme.light" : "settings.theme.dark")}
    </button>
  );
}
