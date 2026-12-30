// Purpose: Bootstrap the React application and load its global styles.
import './lib/perf.js'; // first: sets <html data-perf> before anything renders
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import '@fontsource-variable/inter-tight'; // body / UI font (variable weight)
import '@fontsource/faculty-glyphic'; // heading / display font (single weight 400)
import '@fontsource/michroma'; // footer wordmark only (single weight 400)
import './typography.css'; // type scale for Faculty Glyphic + Inter Tight, loaded last
import './theme.css'; // site-wide Day / Dark mode (excludes Hero, About, Footer)
import './perf.css'; // phone / low-end overrides, must stay last

// The pinned hero stage depends on scroll position; always start at the top.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const rootEl = document.getElementById('root');
let mounted = false;
function mount() {
  if (mounted || !rootEl) return;
  mounted = true;
  createRoot(rootEl).render(<App />);
}

// The site was updated while this tab was open: the old page files are gone, so load the new version (once).
window.addEventListener('vite:preloadError', () => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('ct-reload') || 0) < 30000) return;
    sessionStorage.setItem('ct-reload', String(Date.now()));
  } catch {
    return; // no storage: never risk a reload loop
  }
  window.location.reload();
});

const cssLink = document.querySelector('link[data-main-css]');
if (!cssLink || cssLink.sheet) {
  mount();
} else {
  const ready = () => {
    if (cssLink.rel === 'preload') cssLink.rel = 'stylesheet';
    if (cssLink.sheet) mount();
    else setTimeout(mount, 40);
  };
  cssLink.addEventListener('load', ready);
  cssLink.addEventListener('error', mount);
  if (cssLink.rel === 'stylesheet') ready();
  setTimeout(() => {
    if (!cssLink.sheet) cssLink.rel = 'stylesheet'; // the styles must switch on even if the load event was missed
    mount();
  }, 1500);
}

// Wake the free Render server (it sleeps when idle) so forms answer fast, but only after the page has loaded,
// so this request never slows the first screen.
// (Not needed when the website and the API are one app, see HOSTINGER.md.)
if (!import.meta.env.VITE_ONE_SERVER) window.addEventListener('load', () => {
  setTimeout(() => {
    fetch(`${import.meta.env.VITE_API_URL || 'https://clicktot-fron-back.onrender.com'}/api/health`, { mode: 'no-cors' }).catch(() => {});
  }, 3000);
});