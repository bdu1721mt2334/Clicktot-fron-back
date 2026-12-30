// Purpose: Compose the home page sections and coordinate navigation, shared scrolling, and service overlays.
import { useState, useCallback, useEffect, useRef, lazy, Suspense, startTransition } from "react";
import { Navbar } from "@/components/Navbar/Navbar";
import { Earthrise } from "@/pages/Earthrise/Earthrise";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useTextFade } from "@/hooks/useTextFade";
import useSiteTheme from "@/hooks/useSiteTheme";
import ScrollTop from "@/components/ScrollTop/ScrollTop";
import ScrollRail from "@/components/ScrollRail/ScrollRail";
import { startScroll, scrollToTarget, jumpTo } from "@/lib/scroll";
import PageLoading from "@/components/PageLoading/PageLoading";
import { budgetPhone, whenHeroQuiet } from "@/lib/heroIdle";
import { PHONE_STILL } from "@/lib/perf";
import { usePathname, useLocation, getQuery, navigate } from "@/lib/router";
import { SHOW_CASE_STUDY } from "@/lib/siteFlags";
import { resolveServiceUrl, servicePathFor } from "@/pages/Services/serviceRoutes";
import { scrollPageToTop } from "@/lib/pageScroll";

const REST_H_KEY = "ct-home-rest-h";
const REST_VH_GUESS = 8.1; // first visit only: rough height of the home sections, in viewport heights
const loadHomeRest = () => import("./HomeRest");
const HomeRest = lazy(loadHomeRest);
const MobileAbout = lazy(() => import("@/pages/About/AboutClicktots"));

// Inner pages are separate chunks (prefetched while idle after interaction, never during initial load).
const loaders = {
  service: () => import("@/pages/Services/ServiceOverlay"),
  blog: () => import("@/pages/Blog/BlogOverlay"),
  career: () => import("@/pages/Career/CareerOverlay"),
  case: () => import("@/pages/CaseStudy/CaseStudyOverlay"),
  hub: () => import("@/pages/ServicesHub/ServicesHubOverlay"),
  clients: () => import("@/pages/Clients/ClientsOverlay"),
  contact: () => import("@/pages/Contact/ContactOverlay"),
  privacy: () => import("@/pages/Privacy/PrivacyOverlay")
};
const ServiceOverlay = lazy(loaders.service);
const BlogOverlay = lazy(loaders.blog);
const CareerOverlay = lazy(loaders.career);
const CaseStudyOverlay = lazy(loaders.case);
const ServicesHubOverlay = lazy(loaders.hub);
const ClientsOverlay = lazy(loaders.clients);
const ContactOverlay = lazy(loaders.contact);
const PrivacyOverlay = lazy(loaders.privacy);

// Route table: "/<base>" and "/<base>/<slug>" for every shutter-style inner page.
const ROUTES = [
  { id: "blogs", base: "blog", re: /^\/blog(?:\/([^/]+))?$/i, title: "Blog" },
  { id: "career", base: "career", re: /^\/career(?:\/([^/]+))?$/i, title: "Careers" },
  // hidden for now (lib/siteFlags.js): without this line /case-study opens the home page
  ...(SHOW_CASE_STUDY ? [{ id: "casestudy", base: "case-study", re: /^\/case-study(?:\/([^/]+))?$/i, title: "Case Study" }] : []),
  { id: "clients", base: "clients", re: /^\/clients$/i, title: "Our Clients" },
  { id: "contact", base: "contact", re: /^\/contact$/i, title: "Contact" },
  // Google's app settings link to this address: keep it
  { id: "privacy", base: "privacy-policy", re: /^\/privacy-policy$/i, title: "Privacy Policy" }
];
const ROUTE_BY_ID = Object.fromEntries(ROUTES.map((r) => [r.id, r]));
const idle =
  typeof window !== "undefined" && window.requestIdleCallback
    ? (f) => window.requestIdleCallback(f, { timeout: 6000 })
    : (f) => setTimeout(f, 3000);

/** Stays true once `open` has been true, so a lazy overlay remains mounted for its closing animation. */
function useEverOpen(open) {
  const [ever, setEver] = useState(open);
  if (open && !ever) setEver(true);
  return ever || open;
}

function HomePage() {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setRevealed(true), 120);
    return () => clearTimeout(t);
  }, []);
  const reduced = useReducedMotion();
  const [theme, toggleTheme] = useSiteTheme();
  useTextFade(reduced);

  // Mount below-the-fold chunk on first user scroll/interaction or deep-link (keeps initial LCP & main thread ultra-fast)
  const [restReady, setRestReady] = useState(false);
  useEffect(() => {
    if (restReady) return;
    let done = false;
    let cancelWait;
    let fallback;
    // (a tap is not a reason: tapping the menu used to build the whole home page while the next page opened)
    const EVENTS = ["scroll", "wheel", "keydown"];
    const go = (urgent) => {
      if (done) return;
      done = true;
      EVENTS.forEach((e) => window.removeEventListener(e, now));
      if (urgent) setRestReady(true);
      else startTransition(() => setRestReady(true));
    };
    const now = () => {
      clearTimeout(fallback);
      if (!budgetPhone()) return go(false);
      EVENTS.forEach((e) => window.removeEventListener(e, now));
      // Start the download on the first swipe, but keep React off that swipe.
      loadHomeRest().catch(() => {});
      cancelWait = whenHeroQuiet(() => go(false), 1.6);
    };
    if (
      window.scrollY > 10 ||
      window.location.hash ||
      window.location.pathname.replace(/\/+$/, "") !== ""
    ) {
      go(true);
      return undefined;
    }
    EVENTS.forEach((e) => window.addEventListener(e, now, { passive: true }));
    if (budgetPhone()) fallback = setTimeout(now, 2200);
    return () => {
      clearTimeout(fallback);
      cancelWait?.();
      EVENTS.forEach((e) => window.removeEventListener(e, now));
    };
  }, [restReady]);

  // Don't wait for the first scroll: once the hero has painted and the browser is idle, download the rest of the
  // home page (one chunk) plus the hero's other layer images, then mount it in a low-priority transition. By the
  // time the visitor scrolls to About, everything is already there (before, the chunk was fetched on first scroll).
  useEffect(() => {
    if (restReady) return undefined;
    let cancelled = false;
    let t1;
    let stopWaiting = () => { };
    const run = () => {
      t1 = setTimeout(() => {
        if (cancelled) return;
        // (the hero's pictures are already loaded by the hero itself – no second copy is fetched here)
        const chunk = loadHomeRest().catch(() => { });
        // On budget phones the first effect handles the swipe. Only warm the
        // module here, without a second listener racing the quiet period.
        if (budgetPhone()) return;
        const mountRest = () =>
          chunk.then(() => {
            if (cancelled) return;
            idle(() => {
              if (!cancelled) startTransition(() => setRestReady(true));
            });
          });
        // phones: the code downloads now, but the ~1,700 elements below the hero are built on the first scroll
        // (the hero stays pinned for a while, so they are ready long before About). That keeps the phone free
        // while the first screen settles (it was most of the "Total Blocking Time").
        if (window.matchMedia("(pointer: coarse)").matches && window.scrollY < 10) {
          const go = () => {
            ["scroll", "keydown"].forEach((e) => window.removeEventListener(e, go));
            clearTimeout(fallback);
            mountRest();
          };
          ["scroll", "keydown"].forEach((e) => window.addEventListener(e, go, { once: true, passive: true }));
          const fallback = setTimeout(go, 12000);
          stopWaiting = () => {
            ["scroll", "keydown"].forEach((e) => window.removeEventListener(e, go));
            clearTimeout(fallback);
          };
        } else mountRest();
      }, 900);
    };
    if (document.readyState === "complete") run();
    else window.addEventListener("load", run, { once: true });
    return () => {
      cancelled = true;
      clearTimeout(t1);
      stopWaiting();
      window.removeEventListener("load", run);
    };
  }, [restReady]);

  // Scrollbar stability: the below-the-fold sections mount on first scroll, which made the page suddenly much
  // taller (big scrollbar thumb → small after a little scroll). Until they mount, an empty spacer of the
  // same height (remembered from the last visit, estimated the first time) holds the page height steady.
  const spacerRef = useRef(null);
  const baseHeight = useRef(0);
  const [spacerH] = useState(() => {
    try {
      const saved = Number(window.sessionStorage.getItem(REST_H_KEY) || window.localStorage.getItem(REST_H_KEY));
      if (saved > 500) return saved;
    } catch {
      /* storage blocked – use the estimate */
    }
    return Math.round(window.innerHeight * REST_VH_GUESS);
  });
  useEffect(() => {
    if (!restReady && spacerRef.current) {
      baseHeight.current = document.documentElement.scrollHeight - spacerRef.current.offsetHeight;
    }
  }, [restReady]);
  useEffect(() => {
    if (!restReady) return undefined;
    // once the sections have laid out, remember their real height for next time
    const t = setTimeout(() => {
      const h = Math.round(document.documentElement.scrollHeight - baseHeight.current);
      if (baseHeight.current > 0 && h > 500) {
        try {
          window.localStorage.setItem(REST_H_KEY, String(h));
        } catch {
          /* ignore */
        }
      }
    }, 4000);
    return () => clearTimeout(t);
  }, [restReady]);

  // Each home section's endless decoration only runs while that section is near the screen (perf.css → .ct-rest)
  const flowRef = useRef(null);
  useEffect(() => {
    const flow = flowRef.current;
    if (!flow || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle("ct-rest", !e.isIntersecting)),
      { rootMargin: "40% 0px" }
    );
    const watch = () => [...flow.children].forEach((el) => io.observe(el));
    watch();
    const mo = new MutationObserver(watch); // the lower sections arrive a little later
    mo.observe(flow, { childList: true });
    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, []);

  const pathname = usePathname();
  // the home sections are built only when they can be seen: on the home page and /about (it lives
  // there). With Blog / Case Study / Career… open on top they wait, so that page opens without the phone also
  // building ~1,700 home elements behind it. Once built they stay.
  const restShown = useRef(false);
  const mobileAbout = PHONE_STILL && /^\/about\/?$/i.test(pathname);
  const homeSide = PHONE_STILL ? pathname === "/" : /^\/?$|^\/about(\/|$)/i.test(pathname);
  const showRest = restReady && (homeSide || restShown.current);
  if (showRest) restShown.current = true;
  useLocation(); // re-render on ?query changes too (/service?category=…)
  const svcUrl = resolveServiceUrl(pathname);
  const service = svcUrl?.kind === "service" ? svcUrl.service : null;
  // old / alias service URLs (/services, /services/<x>, /service-seo, /SEO, /Marketing …) → the new address
  useEffect(() => {
    if (svcUrl?.kind === "redirect") navigate(svcUrl.to, { replace: true });
  }, [svcUrl]);

  const route = svcUrl ? null : ROUTES.find((r) => r.re.test(pathname)) || null;
  const routeSlug = route ? pathname.match(route.re)[1] || null : null;
  const blogOpen = route?.id === "blogs";
  const careerOpen = route?.id === "career";
  const caseStudyOpen = route?.id === "casestudy";
  const hubRoute = svcUrl?.kind === "hub";
  const clientsOpen = route?.id === "clients";
  const contactOpen = route?.id === "contact";
  const privacyOpen = route?.id === "privacy";
  // older ?category= links: the category has its own page now
  const legacyCat = hubRoute ? getQuery("category") : null;
  useEffect(() => {
    if (legacyCat) navigate(servicePathFor(legacyCat), { replace: true });
  }, [legacyCat]);

  // A service opened from the services page opens ON TOP of it: the services page stays open underneath,
  // so closing the service (Esc / back) lands on the same place there.
  const hubKeep = useRef(false);
  const hubWasOpen = useRef(false);
  if (service && hubWasOpen.current) hubKeep.current = true;
  // a service page closing back onto the (still open) services page shrinks away instead of waiting
  const serviceBackToHub = !service && hubKeep.current;
  if (!service) hubKeep.current = false;
  const hubOpen = hubRoute || (!!service && hubKeep.current);
  hubWasOpen.current = hubOpen;

  const closeOverlay = useCallback(() => navigate("/"), []);
  // closing a service opened from the services page goes back there
  // (when that page is the entry right below, step back to it so history does not grow a loop)
  const closeService = useCallback(() => {
    if (hubKeep.current && window.history.state?.ctFromHub) window.history.back();
    else if (hubKeep.current) navigate("/service");
    else navigate("/");
  }, []);
  const serviceMounted = useEverOpen(!!service);
  const blogMounted = useEverOpen(blogOpen);
  const careerMounted = useEverOpen(careerOpen);
  const caseMounted = useEverOpen(caseStudyOpen);
  const hubMounted = useEverOpen(hubOpen);
  const clientsMounted = useEverOpen(clientsOpen);
  const contactMounted = useEverOpen(contactOpen);
  const privacyMounted = useEverOpen(privacyOpen);

  // Fetch every inner page ahead of time (see below)
  useEffect(() => {
    // Mobile loads the requested page on demand. Do not parse every other
    // route in the middle of the visitor's first swipe.
    if (PHONE_STILL) {
      // Begin the selected import on finger-down, without competing with
      // three unrelated downloads when the drawer is opened.
      const warmTarget = e => {
        if (navigator.connection?.saveData) return;
        const id = e.target.closest?.("[data-warm]")?.dataset.warm;
        const pick = {blogs:loaders.blog, career:loaders.career, contact:loaders.contact,
          casestudy:loaders.case, hub:loaders.hub, service:loaders.service,
          about:()=>import("@/pages/About/AboutClicktots"),
          clients:loaders.clients};
        if (id && Object.prototype.hasOwnProperty.call(pick,id)) pick[id]().catch(()=>{});
      };
      window.addEventListener("pointerdown", warmTarget, {passive:true});
      return () => window.removeEventListener("pointerdown", warmTarget);
    }
    const EVENTS = ["wheel", "touchstart", "pointerdown", "keydown"];
    // Every page's code is fetched ahead, one after another, so a tap in the menu opens the page at once
    // (on a phone network, waiting for a page's code after the tap looked like the site was stuck).
    // Starts 3.5 s after the page has loaded, at the first touch / scroll, or the moment the menu opens.
    let warmed = false;
    const warmNow = (delay = 0) => {
      if (warmed) return;
      warmed = true;
      EVENTS.forEach((e) => window.removeEventListener(e, onFirst));
      const order = [
        loaders.blog,
        ...(SHOW_CASE_STUDY ? [loaders.case] : []),
        loaders.career,
        loaders.contact,
        loadHomeRest, // the home sections (About lives there)
        () => import("@/pages/About/AboutClicktots"),
        loaders.clients,
        loaders.hub,
        loaders.service,
      ];
      // one page at a time, each only when the phone is free (never while a page is opening and loading its
      // pictures), so the fetching ahead never slows the page the visitor is looking at
      const whenFree = () =>
        new Promise((r) =>
          window.requestIdleCallback ? window.requestIdleCallback(() => r(), { timeout: 2500 }) : setTimeout(r, 500)
        );
      setTimeout(
        () => order.reduce((p, load) => p.then(whenFree).then(() => load().catch(() => {})), Promise.resolve()),
        delay
      );
    };
    const onFirst = () => idle(() => warmNow(800));
    EVENTS.forEach((e) => window.addEventListener(e, onFirst, { passive: true, once: true }));
    const onMenu = () => warmNow(450); // after the menu's own opening animation
    window.addEventListener("clicktots:warm-pages", onMenu);
    const onLoad = () => setTimeout(() => idle(() => warmNow()), 3500);
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return () => {
      EVENTS.forEach((e) => window.removeEventListener(e, onFirst));
      window.removeEventListener("clicktots:warm-pages", onMenu);
      window.removeEventListener("load", onLoad);
    };
  }, []);

  // One rAF loop + smooth scroll for the whole page
  useEffect(() => startScroll(reduced), [reduced]);

  useEffect(() => {
    const base = "Clicktots Technologies";
    document.title = service
      ? `${service.name} · ${base}`
      : route
        ? `${route.title} · ${base}`
        : `${base} · AI-Powered Digital Marketing Agency in Chennai`;
  }, [service, route, pathname]); // (an open article, case study or job then adds its own name: lib/pageTitle.js)

  // a wrong or old web address: open the home page (before, only the top of the home page showed)
  useEffect(() => {
    // the Projects page became the Clients page: old links and bookmarks go there
    if (/^\/projects?(\/|$)/i.test(pathname)) navigate("/clients", { replace: true });
    else if (!route && !svcUrl && !/^\/(about)?$/i.test(pathname)) navigate("/", { replace: true });
  }, [route, svcUrl, pathname]);

  // sibling / next service: replaces the entry, keeping its "opened from the services page" mark
  const openService = useCallback(
    (path) => navigate(path, { replace: true, state: window.history.state?.ctFromHub ? { ctFromHub: true } : null }),
    []
  );

  // The active nav tab always comes from the URL (so browser back / forward keep it right),
  // and on the home page from where the user is scrolled.
  // On the home page the pill stays on "Home" the whole way down (it used to jump to "Services" while the
  // services ring was on screen); "Services" is lit only on a service page.
  const activeTab = service || hubRoute
    ? "services"
    : route
      ? route.id
      : /^\/about/i.test(pathname)
        ? "about"
        : "home";

  const handleTabChange = useCallback((id) => {
    const onHome = window.location.pathname.replace(/\/+$/, "") === "";
    // already on this tab's page (e.g. "Clients" while at the bottom of the clients page):
    // glide that page back to its beginning instead of doing nothing
    const TAB_PATH = { about: "/about", services: "/service" };
    const tabPath = TAB_PATH[id] || (ROUTE_BY_ID[id] ? `/${ROUTE_BY_ID[id].base}` : null);
    if (tabPath && window.location.pathname.replace(/\/+$/, "").toLowerCase() === tabPath) {
      scrollPageToTop();
      return;
    }
    // Leaving an inner page for a spot on the home page: put the home page in place right away (it is hidden
    // behind the inner page, so the jump is invisible), then close the inner page. Before, the home page was
    // scrolled only after the inner page had gone, and that scroll was lost – "Home" left you at Services.
    const homeAt = (getY, fallback) => {
      const y = getY();
      if (onHome && y != null) return fallback();
      if (!onHome) {
        if (y != null) jumpTo(y);
        navigate("/", { shutter: true }); // the page shrinks back into the clicked Home tab
      }
      if (y == null) {
        // section not on the page yet: scroll once it is (scrollToTarget waits for the inner page to close)
        // wait until the section exists AND has stopped moving (the lazy sections above it are still
        // laying out right after they mount, so an early target lands too high on the page)
        const t0 = performance.now();
        let prev = null;
        const retry = () => {
          const cur = getY();
          const stable = cur != null && prev != null && Math.abs(cur - prev) < 2;
          if (stable || performance.now() - t0 > 4000) return fallback();
          prev = cur;
          setTimeout(retry, 150);
        };
        setTimeout(retry, 150);
      }
    };
    if (id === "home") homeAt(() => 0, () => scrollToTarget(0));
    else if (id === "about") {
      setRestReady(true);
      navigate("/about", { shutter: true }); // from the navbar: the page pops out of the clicked tab
    } else if (id === "services") {
      // "Services" (navbar, footer, breadcrumbs) opens the services page with all categories
      navigate("/service", { shutter: true });
    } else if (ROUTE_BY_ID[id]) navigate(`/${ROUTE_BY_ID[id].base}`, { shutter: true });
  }, []);

  // breadcrumbs on inner pages navigate exactly like the navbar tabs
  useEffect(() => {
    const onTab = (e) => e.detail && handleTabChange(e.detail);
    window.addEventListener("clicktots:nav-tab", onTab);
    return () => window.removeEventListener("clicktots:nav-tab", onTab);
  }, [handleTabChange]);

  return (
    <div className="relative min-h-screen bg-[#05070c] text-[#10291a] selection:bg-[#0a84ff] selection:text-white font-sans antialiased overflow-x-clip">
      {/* Navbar: shown immediately on first paint */}
      <Navbar
        isRevealed={revealed}
        logoLanded={revealed}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onLogoClick={() => handleTabChange("home")}
        onToggleTheme={toggleTheme}
        theme={theme}
      />

      {/* Day / Dark mode switch: one fixed button, same place on every page */}
      {/* the day / night switch lives in the navbar row (last item) on every screen size */}



      {/* Back-to-top: progress ring + arrow, same on every page */}
      <ScrollTop />

      {/* the site scrollbar: drawn inside the layout (square, brand blue), follows the page on top */}
      <ScrollRail />

      {/* Hero: Earthrise displays immediately on first paint with no intro screen */}
      <div ref={flowRef} className="ct-home-flow" data-entry-page="home">
      <Earthrise />

      {showRest ? (
        <Suspense
          fallback={
            <>
              <div aria-hidden="true" style={{ height: spacerH, pointerEvents: "none" }} />
              {/* About tapped before the home sections' code arrived: show it is loading */}
              {pathname !== "/" && <PageLoading />}
            </>
          }
        >
          <HomeRest reduced={reduced} theme={theme} />
        </Suspense>
      ) : (
        <div ref={spacerRef} aria-hidden="true" style={{ height: spacerH, pointerEvents: "none" }} />
      )}
      </div>

      {/* Mobile routes load independently of the long home page. */}
      {mobileAbout && (
        <Suspense fallback={<PageLoading />}>
          <MobileAbout open instant showLabel={false} onClose={closeOverlay}
            onExploreWork={() => navigate("/clients")} />
        </Suspense>
      )}
      {serviceMounted && (
        <Suspense fallback={<PageLoading />}>
          <ServiceOverlay service={service} onClose={closeService} onNavigate={openService} backToHub={serviceBackToHub} />
        </Suspense>
      )}
      {blogMounted && (
        <Suspense fallback={<PageLoading />}>
          <BlogOverlay open={blogOpen} slug={routeSlug} onClose={closeOverlay} />
        </Suspense>
      )}
      {careerMounted && (
        <Suspense fallback={<PageLoading />}>
          <CareerOverlay open={careerOpen} slug={routeSlug} onClose={closeOverlay} />
        </Suspense>
      )}
      {hubMounted && (
        <Suspense fallback={<PageLoading />}>
          <ServicesHubOverlay
            open={hubOpen}
            covered={!!service}
            onClose={closeOverlay}
          />
        </Suspense>
      )}
      {clientsMounted && (
        <Suspense fallback={<PageLoading />}>
          <ClientsOverlay open={clientsOpen} onClose={closeOverlay} />
        </Suspense>
      )}
      {contactMounted && (
        <Suspense fallback={<PageLoading />}>
          <ContactOverlay open={contactOpen} onClose={closeOverlay} />
        </Suspense>
      )}
      {privacyMounted && (
        <Suspense fallback={<PageLoading />}>
          <PrivacyOverlay open={privacyOpen} onClose={closeOverlay} />
        </Suspense>
      )}
      {caseMounted && (
        <Suspense fallback={<PageLoading />}>
          <CaseStudyOverlay open={caseStudyOpen} slug={routeSlug} onClose={closeOverlay} />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return <HomePage />;
}