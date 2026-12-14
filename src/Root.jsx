import React, { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { I18nProvider } from "./i18n/I18nProvider";
import PublicLayout from "./site/PublicLayout";
import Home from "./site/Home";
import About from "./site/About";
import Pricing from "./site/Pricing";
import GuidesIndex from "./site/GuidesIndex";
import GuidePage from "./site/GuidePage";
import NotFound from "./site/NotFound";
import LegalPage from "./site/LegalPage";
import { COLORS } from "./lib/theme";
import ErrorBoundary from "./components/ErrorBoundary";
import { flagOn } from "./lib/flags";

// The signed-in app is its own chunk: public pages (prerendered, crawlable)
// never load Supabase, the catalog search or the calculator.
const OwnerDashboard = lazy(() => import("./components/owner/OwnerDashboard"));
const App = lazy(() => import("./App"));
// The Shop is public (no sign-in) but loaded on demand: the cart, checkout and image code stay out of the home page.
const ShopRoutes = lazy(() => import("./site/shop/ShopRoutes"));
// The QR buyer page (/o/<code>): public, no sign-in, its own small chunk.
const BuyerPage = lazy(() => import("./site/buyer/BuyerPage"));
// Dev-only screen previews; `import.meta.env.DEV` is false in production
// builds, so this route and its chunk are dropped there.
const DevScreens = import.meta.env.DEV ? lazy(() => import("./dev/DevScreens")) : null;
const Styleguide = import.meta.env.DEV ? lazy(() => import("./dev/Styleguide")) : null;
const Directions = import.meta.env.DEV ? lazy(() => import("./dev/Directions")) : null;
// Motion prototypes (docs/redesign/MOTION-BRAINSTORM.md), dev only like /dev/*.
const MotionLab = import.meta.env.DEV ? lazy(() => import("./lab/MotionLab")) : null;

function AppLoading() {
  return <div className="min-h-screen" style={{ backgroundColor: COLORS.paper }} />;
}

// Old /guides/<slug> links, for client-side navigation and `vite dev`; on the
// server the same move is a 301 (vercel.json).
function GuideRedirect() {
  const { pathname, search } = useLocation();
  return <Navigate to={pathname.replace(/\/guides(?=\/|$)/, "/library") + search} replace />;
}

// The Batch history page is retired (2026-12-13): its records live in the
// Journal, so its addresses open the room, keeping a batch pick (?batch=…).
function BatchHistoryRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/journal${search}`} replace />;
}

function PublicRoutes() {
  return (
    <PublicLayout>
      <Routes>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="pricing" element={<Pricing />} />
        <Route path="library" element={<GuidesIndex />} />
        <Route path="library/:slug" element={<GuidePage />} />
        <Route path="guides/*" element={<GuideRedirect />} />
        <Route path="shop/*" element={flagOn("shop") ? <Suspense fallback={null}><ShopRoutes /></Suspense> : <NotFound />} />
        <Route path="privacy" element={<LegalPage page="privacy" />} />
        <Route path="terms" element={<LegalPage page="terms" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </PublicLayout>
  );
}

const appElement = (
  <I18nProvider><ErrorBoundary><Suspense fallback={<AppLoading />}><App /></Suspense></ErrorBoundary></I18nProvider>
);
// The Journal has an Arabic address of its own (/ar/journal), like the public pages.
const arAppElement = (
  <I18nProvider locale="ar"><ErrorBoundary><Suspense fallback={<AppLoading />}><App /></Suspense></ErrorBoundary></I18nProvider>
);

export default function Root() {
  return (
    <Routes>
      <Route path="/admin/:userId?" element={<Suspense fallback={<AppLoading />}><OwnerDashboard /></Suspense>} />
      <Route path="/app/batches" element={<BatchHistoryRedirect />} />
      <Route path="/app/:tab?" element={appElement} />
      <Route path="/bench" element={appElement} />
      <Route path="/bench/journal" element={<BatchHistoryRedirect />} />
      <Route path="/bench/orders" element={appElement} />
      <Route path="/ar/bench" element={arAppElement} />
      <Route path="/ar/bench/orders" element={arAppElement} />
      <Route path="/journal" element={appElement} />
      <Route path="/ar/journal" element={arAppElement} />
      <Route path="/wardrobe" element={appElement} />
      <Route path="/atlas/*" element={appElement} />
      <Route path="/atlas" element={appElement} />
      <Route path="/salon/*" element={appElement} />
      <Route path="/salon" element={appElement} />
      <Route path="/nose" element={appElement} />
      <Route path="/o/:code" element={<I18nProvider locale="en"><Suspense fallback={<AppLoading />}><BuyerPage /></Suspense></I18nProvider>} />
      <Route path="/ar/o/:code" element={<I18nProvider locale="ar"><Suspense fallback={<AppLoading />}><BuyerPage /></Suspense></I18nProvider>} />
      {DevScreens && (
        <Route path="/dev/:screen?" element={<I18nProvider><Suspense fallback={<AppLoading />}><DevScreens /></Suspense></I18nProvider>} />
      )}
      {MotionLab && (
        <Route path="/lab/motion" element={<Suspense fallback={<AppLoading />}><MotionLab /></Suspense>} />
      )}
      {Directions && (
        <Route path="/dev/directions" element={<Suspense fallback={<AppLoading />}><Directions /></Suspense>} />
      )}
      {Styleguide && (
        <>
          <Route path="/dev/design" element={<I18nProvider locale="en"><Suspense fallback={<AppLoading />}><Styleguide /></Suspense></I18nProvider>} />
          <Route path="/ar/dev/design" element={<I18nProvider locale="ar"><Suspense fallback={<AppLoading />}><Styleguide /></Suspense></I18nProvider>} />
          <Route path="/styleguide" element={<I18nProvider locale="en"><Suspense fallback={<AppLoading />}><Styleguide /></Suspense></I18nProvider>} />
          <Route path="/ar/styleguide" element={<I18nProvider locale="ar"><Suspense fallback={<AppLoading />}><Styleguide /></Suspense></I18nProvider>} />
        </>
      )}
      <Route path="/ar/*" element={<I18nProvider locale="ar"><PublicRoutes /></I18nProvider>} />
      <Route path="/*" element={<I18nProvider locale="en"><PublicRoutes /></I18nProvider>} />
    </Routes>
  );
}
