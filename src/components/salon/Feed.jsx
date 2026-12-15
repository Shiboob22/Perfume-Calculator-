import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import { Link, Stagger } from "../../motion";
import { COLORS, choice } from "../../lib/theme";
import { onChoiceKeys } from "../kx/choiceKeys";
import { useI18n } from "../../i18n/I18nProvider";
import { getFeed } from "../../lib/salonApi";
import Button from "../kx/Button";
import ListSkeleton from "../kx/ListSkeleton";
import PostCard from "./PostCard";
import { useRoomScene } from "../../motion/gsap/index.js";
import { pagesIn } from "./scene.js";

const TABS = ["all", "recipe", "review", "following"];
const PAGE = 20;

// The feed: everyone's public recipes and reviews, newest first, with the
// kind filter and the people you follow. With `handle` it is one person's
// posts (their profile page).
export default function Feed({ handle = null, emptyKey = "salon.feed.empty" }) {
  const { t } = useI18n();
  const { state } = useLocation();
  const writtenPost = useNavigationType() === "PUSH" ? state?.writtenPost : null;
  const [params, setParams] = useSearchParams();
  const tab = handle ? "all" : TABS.includes(params.get("tab")) ? params.get("tab") : "all";
  const [rows, setRows] = useState(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef(null);
  useRoomScene(ref, pagesIn, [tab, rows?.length ?? -1]);

  const load = useCallback(async (before = null) => {
    const page = await getFeed({ handle, kind: tab === "recipe" || tab === "review" ? tab : null, following: tab === "following", before, limit: PAGE });
    return page;
  }, [handle, tab]);

  useEffect(() => {
    let live = true;
    setRows(null); setFailed(false);
    load().then((page) => { if (live) { setRows(page); setMore(page.length === PAGE); } }).catch(() => { if (live) { setRows([]); setFailed(true); } });
    return () => { live = false; };
  }, [load]);

  async function loadMore() {
    setBusy(true);
    try {
      const page = await load(rows[rows.length - 1].created_at);
      setRows((r) => [...r, ...page]); setMore(page.length === PAGE);
    } catch { setFailed(true); } finally { setBusy(false); }
  }

  return (
    <section ref={ref} aria-labelledby="salon-feed-h">
      <h2 id="salon-feed-h" className="sr-only">{t("salon.feed.label")}</h2>
      {!handle && (
        <div role="group" aria-label={t("salon.feed.tabsLabel")} onKeyDown={onChoiceKeys} className="flex flex-wrap gap-2 mb-5">
          {TABS.map((id) => (
            <button key={id} type="button" aria-pressed={tab === id}
              onClick={() => setParams(id === "all" ? {} : { tab: id }, { replace: true })}
              className="px-3 min-h-[44px] text-sm border rounded" style={choice(tab === id)}>
              {t(`salon.feed.${id}`)}
            </button>
          ))}
        </div>
      )}
      {failed && <p role="alert" className="text-sm mb-3" style={{ color: COLORS.danger }}>{t("salon.loadFailed")}</p>}
      {rows === null && <ListSkeleton label={t("salon.loading")} rows={3} framed />}
      {rows && rows.length === 0 && !failed && (
        <p className="text-sm" style={{ color: COLORS.inkSoft }}>
          {tab === "following" ? t("salon.feed.emptyFollowing") : t(emptyKey)}{" "}
          {!handle && <Link to="/salon/new" className="underline underline-offset-2" style={{ color: COLORS.forestDeep }}>{t("salon.feed.writeFirst")}</Link>}
        </p>
      )}
      <Stagger as="ul" eager key={tab} className="grid gap-4 list-none p-0 m-0">
        {(rows ?? []).map((p) => (
          <li key={p.id} data-page><PostCard post={p} drying={p.id === writtenPost && p.mine} onRemoved={(id) => setRows((r) => r.filter((x) => x.id !== id))} /></li>
        ))}
      </Stagger>
      {more && <div className="mt-6"><Button variant="secondary" loading={busy} onClick={loadMore}>{t("salon.more")}</Button></div>}
    </section>
  );
}
