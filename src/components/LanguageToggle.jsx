import React from "react";
import { useLocation } from "react-router-dom";
import { useNavigate } from "../motion";
import { COLORS } from "../lib/theme";
import { useI18n } from "../i18n/I18nProvider";

// Shows the other language in its own script, the usual convention. The
// visible word is the accessible name, spoken in that language (lang); an
// aria-label in the current language would be read with the wrong voice.
export default function LanguageToggle({ className = "" }) {
  const { locale, setLocale, t } = useI18n();
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const other = locale === "ar" ? "en" : "ar";
  function switchLanguage() {
    setLocale(other);
    // Arabic app URLs force Arabic. The unprefixed room follows the saved choice.
    if (other === "en" && pathname.startsWith("/ar/")) {
      navigate({ pathname: pathname.slice(3), search, hash }, { replace: true, state });
    }
  }
  return (
    <button
      type="button"
      onClick={switchLanguage}
      title={t("language.switchLabel")}
      lang={other}
      className={`tap text-xs hover:underline ${className}`}
      style={{ color: COLORS.inkSoft }}
    >
      {t("language.switchTo")}
    </button>
  );
}
