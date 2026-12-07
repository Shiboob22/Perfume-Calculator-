import React from "react";
import { COLORS } from "../../lib/theme";
import { useI18n } from "../../i18n/I18nProvider";
import Button from "./Button";

// A list that could not load: one sentence and a Try again button, the same in
// every room (audit F21). `offline` swaps in the no-connection sentence. It
// never stands in for the empty state: the list is unknown, not empty.
export default function ErrorState({ text, offline = false, onRetry, className = "" }) {
  const { t } = useI18n();
  return (
    <div data-load-error={offline ? "offline" : "failed"} className={`kx-settle flex flex-col items-start gap-3 py-2 ${className}`}>
      <p role="alert" style={{ color: COLORS.ink }}>{offline ? t("app.load.offline") : text}</p>
      {onRetry && <Button variant="secondary" onClick={onRetry}>{t("app.crash.retry")}</Button>}
    </div>
  );
}
