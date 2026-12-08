import React from "react";
import { BRAND } from "../brand";
import { useI18n } from "../i18n/I18nProvider";

export default function IdentityLines() {
  const { locale } = useI18n();
  const other = locale === "ar" ? "en" : "ar";
  return (
    <p className="k-identity-lines">
      <span lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>{BRAND.identityTagline[locale]}</span>
      <span lang={other} dir={other === "ar" ? "rtl" : "ltr"}>{BRAND.identityTagline[other]}</span>
    </p>
  );
}
