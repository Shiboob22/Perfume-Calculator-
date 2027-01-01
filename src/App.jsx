import React, { useState, useEffect, lazy, Suspense } from "react";
import { hasBenchPlan } from "./lib/benchPlan";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { useSmoothScroll } from "./motion/useSmoothScroll.js";
import { useNavigate } from "./motion";
import { flagOn } from "./lib/flags";
import { useIosChrome, iosOn } from "./lib/iosChrome";
import "./ios.css";
import { tabFromPath, tabPath } from "./routes";
import RenameNotice from "./components/kx/RenameNotice";
import { SiteFooter, SiteHeader } from "./components/SiteChrome";
import AppNav, { AccountMenu } from "./components/AppNav";
import PerfumeSearch from "./components/PerfumeSearch";
import { COLORS } from "./lib/theme";
import { surfaceCss } from "./lib/surfaces";
import AuthGate from "./components/AuthGate";
import { signOut } from "./lib/auth";
import { useI18n, hasLocalChoice } from "./i18n/I18nProvider";
import ProLocked from "./components/ProLocked";
import { EntitlementsProvider, useEntitlements } from "./lib/useEntitlements";
import { ProfileProvider, useProfile, isFirstVisit } from "./lib/useProfile";
import { refFrom } from "./lib/calcPrefill";
import { can, journalOpen } from "./lib/entitlements";
import { UpgradeProvider, PlanBadge } from "./components/plan/Upgrade";
import { fetchPopular, warmUp } from "./lib/searchApi";
import { flush } from "./lib/outbox";
import { logBatch, listBatches, saveCheckIn } from "./lib/fragranceApi";
import { notesDue, JOURNAL_CHANGED } from "./lib/journal";
import { installGlobalHandlers } from "./lib/reportError";
import { PageTransition, Progress, Skeleton, motionOn } from "./motion";

const SURFACE_CSS = surfaceCss();

// Search ships with the app shell; the other tabs load as separate chunks,
// fetched while the browser is idle after first paint so a tab switch never
// waits on the network.
const loaders = {
  selector: () => import("./components/Selector"),
  calculator: () => import("./components/FragranceBlendCalculator"),
  journal: () => import("./components/journal/JournalRoom"),
  inventory: () => import("./components/Inventory"),
  ask: () => import("./components/PerfumerChat"),
};
const Selector = lazy(loaders.selector);
const FragranceBlendCalculator = lazy(loaders.calculator);
const JournalRoom = lazy(loaders.journal);
const Inventory = lazy(loaders.inventory);
const PerfumerChat = lazy(loaders.ask);
const BenchMode = lazy(() => import("./components/BenchMode"));
const BenchCards = lazy(() => import("./components/BenchCards"));
const Account = lazy(() => import("./components/Account"));
const Labels = lazy(() => import("./components/Labels"));
const Wardrobe = lazy(() => import("./components/wardrobe/Wardrobe"));
const Atlas = lazy(() => import("./components/atlas/Atlas"));
const Salon = lazy(() => import("./components/salon/Salon"));
const Nose = lazy(() => import("./components/nose/Nose"));
const OrderQueue = lazy(() => import("./components/orders/OrderQueue"));

function prefetchTabs() {
  const run = () => Object.values(loaders).forEach((load) => load());
  if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1500);
}

// The tabs of the app menu. Every batch's record lives in the Journal, so the
// app has no history page of its own (2026-12-13).
const TABS = ["search", "selector", "calculator", "journal", "inventory", "ask"];
const DEFAULT_TAB = "calculator";

// The signed-in app: /bench (calculator), /journal (rest tracker and records), /app/<tab>.
export default function App() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { tab: param } = useParams();
  const { pathname, state: navState } = useLocation();
  useSmoothScroll({ pathname });
  useIosChrome(iosOn());
  const tab = tabFromPath(pathname, param);
  // Pour along is full screen only with a batch to pour; opened with nothing it sits in the app (audit L6).
  const pourScreen = tab === "bench" && hasBenchPlan(navState);
  // cards and account are pages of their own, reached from links, not tabs.
  const activeTab = TABS.includes(tab) ? tab : tab === "cards" || tab === "account" || tab === "labels" || tab === "wardrobe" || tab === "atlas" || tab === "salon" || tab === "nose" || tab === "orders" || tab === "bench" ? null : DEFAULT_TAB;
  const wardrobeOn = flagOn("wardrobe");
  const atlasOn = flagOn("atlas");
  const salonOn = flagOn("salon");
  const noseOn = flagOn("nose");
  const shopOn = flagOn("shop");
  const ordersOn = flagOn("orders");
  const setActiveTab = (id) => navigate(`${tabPath(id)}${id === "calculator" ? window.location.search : ""}`);

  // Start the search tab's popular shelf and wake the catalog functions
  // while the session is being checked.
  useEffect(() => { fetchPopular(); warmUp(); }, []);
  useEffect(installGlobalHandlers, []);

  // Each tab is its own page to screen readers and the tab switcher.
  const page = activeTab ?? tab;
  // Pages that draw their own h1 (RoomHeader, audit M4) get no hidden one.
  const pageHeading = ["calculator", "journal", "selector", "account", "wardrobe", "atlas", "salon", "nose", "orders", "inventory", "ask", "labels"].includes(page) ? null
    : TABS.includes(page) ? t(`app.tabs.${page}`) : page === "labels" ? t("labels.title") : page === "cards" ? t("cards.open") : null;
  useEffect(() => {
    const name = TABS.includes(page) ? t(`app.tabs.${page}`) : page === "account" ? t("account.title") : page === "labels" ? t("labels.title") : page === "wardrobe" ? t("wardrobe.title") : page === "atlas" ? t("atlas.title") : page === "salon" ? t("salon.title") : page === "nose" ? t("nose.title") : page === "orders" ? t("orders.title") : null;
    document.title = name ? `${name} — ${t("brand")}` : t("brand");
  }, [page, t]);

  // Batches logged without a connection are sent when the app opens and
  // whenever the connection returns.
  useEffect(() => {
    // Refused batches are kept (see outbox.js); tell the Journal.
    // Queued journal check-ins go with them, in order; a point answered
    // meanwhile on another device counts as sent.
    const sendCheckIn = (c) => saveCheckIn(c).catch((e) => { if (e.code !== "already_answered") throw e; });
    const send = () => flush({ batch: logBatch, checkin: sendCheckIn })
      .then((r) => { if (r.refused.length) window.dispatchEvent(new Event("sh-outbox-refused")); })
      .catch(() => {});
    send();
    window.addEventListener("online", send);
    return () => window.removeEventListener("online", send);
  }, []);
  // Check-ins due, for the badge on the Journal tab: counted once signed in
  // (CountDueCheckIns), then kept in step by the Journal room itself.
  const [dueCount, setDueCount] = useState(0);
  useEffect(() => {
    const update = (e) => setDueCount(e.detail?.due ?? 0);
    window.addEventListener(JOURNAL_CHANGED, update);
    return () => window.removeEventListener(JOURNAL_CHANGED, update);
  }, []);
  useEffect(() => {
    if (window.location.hash && window.location.hash.includes('access_token')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const [selectedPerfume, setSelectedPerfume] = useState(null);
  // The chat stays mounted once opened, so it survives tab switches.
  const [chatOpened, setChatOpened] = useState(false);
  useEffect(() => { if (activeTab === "ask") setChatOpened(true); }, [activeTab]);
  useEffect(prefetchTabs, []);

  function handleSelectPerfume(perfume) {
    setSelectedPerfume(perfume);
    setActiveTab("calculator");
  }

  return (
    <AuthGate>
      {(user) => (
        <EntitlementsProvider>
        <UpgradeProvider>
        <ProfileProvider>
        <ProfileGate>
        <CountDueCheckIns />
        {/* Paper, bench-top and rule textures for the app (see lib/surfaces.js). */}
        <style>{SURFACE_CSS}</style>
        {pourScreen ? (
          // Pour along is full screen: no header or tabs at the scale. PageTransition tells the
          // route change that the page is here (without it the change waits out its 1 s limit).
          <PageTransition as="div"><Suspense fallback={<TabLoading />}><BenchMode /></Suspense></PageTransition>
        ) : (
        <div data-room-interactions="" className="kx-bench-top min-h-screen pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0" style={{ backgroundColor: COLORS.paper }}>
      <SiteHeader zone="app" badge={<PlanBadge />}
        extra={<AccountMenu current={tab === "account"} onSignOut={() => signOut()} />} />
      <AppNav active={activeTab ?? tab ?? null} dueCount={dueCount}
        flags={{ wardrobe: wardrobeOn, atlas: atlasOn, salon: salonOn, nose: noseOn, shop: shopOn, orders: ordersOn }}
        onSignOut={() => signOut()} />

      <Progress />
      <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-4 empty:hidden"><RenameNotice createdAt={user?.created_at} /></div>
      {/* At least one screen tall: a room that is empty for a moment while it loads
          never pulls the footer up into view (layout shift; motion M2). */}
      <PageTransition as="main" className="pb-16 min-h-[100svh]">
        {/* One h1 per page for screen readers; Selector and Account title themselves. */}
        {pageHeading && <h1 className="sr-only">{pageHeading}</h1>}
        <Suspense fallback={<TabLoading />}>
        {tab === "cards" && <BenchCards />}
        {tab === "bench" && <BenchMode />}
        {tab === "atlas" && (atlasOn ? <Atlas /> : <Navigate to="/bench" replace />)}
        {tab === "salon" && (salonOn ? <Salon /> : <Navigate to="/bench" replace />)}
        {tab === "nose" && (noseOn ? <Nose /> : <Navigate to="/bench" replace />)}
        {tab === "wardrobe" && (wardrobeOn ? <Wardrobe /> : <Navigate to="/bench" replace />)}
        {tab === "account" && <Account user={user} />}
        {tab === "labels" && <Labels />}
        {tab !== "cards" && activeTab === "search" && <PerfumeSearch onSelectPerfume={handleSelectPerfume} />}
        {activeTab === "selector" && <Selector onSelectPerfume={handleSelectPerfume} />}
        {activeTab === "calculator" && (
          <FragranceBlendCalculator
            selectedPerfume={selectedPerfume}
            onClearSelection={() => setSelectedPerfume(null)}
            dueCount={dueCount}
          />
        )}
        {activeTab === "journal" && <JournalRoom />}
        {tab === "orders" && (ordersOn ? <Gate feature="orders"><OrderQueue /></Gate> : <Navigate to="/bench" replace />)}
        {activeTab === "inventory" && <Gate feature="inventory"><Inventory /></Gate>}
        {/* Kept mounted so the conversation survives switching tabs. */}
        {(chatOpened || activeTab === "ask") && (
          <div hidden={activeTab !== "ask"}>
            <Gate feature="ai.ask"><PerfumerChat /></Gate>
          </div>
        )}
        </Suspense>
      </PageTransition>
      {/* The flammability line where blending is talked through (audit M9): Ask; the Bench, Pour along and the Salon carry their own. */}
      <SiteFooter safety={activeTab === "ask"} />
    </div>
        )}
        </ProfileGate>
        </ProfileProvider>
        </UpgradeProvider>
        </EntitlementsProvider>
      )}
    </AuthGate>
  );
}

// The app waits for the profile (capped at a few seconds in ProfileProvider)
// so the calculator opens at the saved bottle. A new account goes straight in:
// its first visit, language and the link that brought it are saved quietly.
function ProfileGate({ children }) {
  const profile = useProfile();
  const { locale, setLocale } = useI18n();
  const navigate = useNavigate();
  // The language saved to the account follows the user to a new device (one
  // with no choice of its own yet).
  const saved = profile.profile;
  useEffect(() => {
    if (saved?.locale && !hasLocalChoice()) setLocale(saved.locale);
  }, [saved?.locale, setLocale]);
  const first = isFirstVisit(profile);
  useEffect(() => {
    if (!first) return;
    const { pathname, search, hash } = window.location;
    const ref = refFrom(search);
    // Not saved (offline, say): tried again on the next visit.
    profile.save({ locale: saved?.locale ?? locale, ...(ref ? { signup_ref: ref } : {}), onboarded_at: new Date().toISOString() }).catch(() => {});
    // Someone who signed in from Pricing's Pro link goes back there: the sign-in link drops the #pro.
    if (pathname === "/app/account" && !hash) navigate("/app/account#pro", { replace: true });
  }, [first]); // eslint-disable-line react-hooks/exhaustive-deps -- once per visit
  return profile.loaded ? children : <TabLoading />;
}

// A tab whose feature the plan doesn't include shows the Pro panel instead.
// Nothing is shown until the plan has loaded, so Free users never see a
// feature flash up and then disappear.
function Gate({ feature, children }) {
  const entitlements = useEntitlements();
  if (!entitlements.loaded) return <TabLoading />;
  return can(entitlements, feature) ? children : <ProLocked feature={feature} />;
}

// Counts the check-ins due once there is a session (it renders nothing).
// Inside AuthGate on purpose: asking for batches before sign-in would make
// the auth client read, and clear, a sign-in link's #access_token first.
function CountDueCheckIns() {
  // Free keeps notes on its newest 3 batches, Pro on all: only those can be due.
  const entitlements = useEntitlements();
  const { loaded } = entitlements;
  useEffect(() => {
    if (!loaded) return;
    listBatches(100)
      .then((b) => {
        const open = journalOpen(entitlements, b);
        window.dispatchEvent(new CustomEvent(JOURNAL_CHANGED, { detail: { due: notesDue(b.filter((x) => open.has(x.id))) } }));
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recount when the plan loads or changes
  }, [loaded, entitlements.plan]);
  return null;
}

function TabLoading() {
  const { t } = useI18n();
  // With the motion layer on, a still page of slow-sweeping lines; the words stay for screen readers.
  // Tall enough to keep the footer below the fold, so it does not jump when the page arrives.
  if (motionOn()) {
    return (
      <div className="max-w-3xl mx-auto px-6 sm:px-8 py-10 grid gap-3 content-start min-h-[100svh]" role="status">
        <span className="sr-only">{t("app.loading")}</span>
        <Skeleton w="38%" h={28} />
        <Skeleton w="100%" h={14} />
        <Skeleton w="86%" h={14} />
        <Skeleton w="62%" h={14} />
      </div>
    );
  }
  return (
    <div className="max-w-3xl mx-auto px-6 sm:px-8 py-10 text-xs font-mono min-h-[100svh]" style={{ color: COLORS.inkSoft }}>
      {t("app.loading")}
    </div>
  );
}
