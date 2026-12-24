import { useEffect, useRef, useState } from 'react';

const BASE = import.meta.env.BASE_URL; // "/admin/"
export const Logo = ({ className = 'h-10' }) => (
  <img src={`${BASE}assets/clicktots-logo.webp`} alt="ClickTots Technologies" className={`w-auto select-none ${className}`} draggable="false" />
);

const P = {
  overview: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  enquiries: <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  applications: <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></>,
  emails: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  audit: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  jobs: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18M11 12h2v2h-2z" /></>,
  website: <><rect x="2" y="3" width="20" height="18" rx="2" /><path d="M2 8h20M6 5.5h.01M9 5.5h.01" /></>,
  close: <path d="M18 6 6 18M6 6l12 12" />,
  mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></>,
  lock: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeoff: <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22" /></>,
  arrow: <path d="M5 12h14M13 5l7 7-7 7" />,
  send: <><path d="m22 2-7 20-4-9-9-4z" /><path d="M22 2 11 13" /></>,
  alert: <><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4M12 17h.01" /></>,
  trophy: <><path d="M8 21h8M12 17v4" /><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></>,
};
export const Icon = ({ name, size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">{P[name]}</svg>
);

export const Spinner = ({ full }) => (
  <div className={`flex items-center justify-center ${full ? 'min-h-screen' : 'p-10'}`} role="status" aria-label="Loading">
    <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-rule border-t-brand" />
  </div>
);

// Every button that saves, sends or deletes. While the work runs it looks pressed, shows a small spinner and ignores more
// clicks; when the work is finished (or fails) it goes back to normal. Give it an async onClick, or `busy` for form buttons.
export function Btn({ onClick, busy, busyText, disabled, className = 'btn', children, ...rest }) {
  const [own, setOwn] = useState(false);
  const lock = useRef(false); // set at once, so a fast double click counts as one
  const on = own || Boolean(busy);
  const click = async (e) => {
    if (lock.current || on) { e.preventDefault(); return; }
    const p = onClick?.(e);
    if (!p?.then) return;
    lock.current = true; setOwn(true);
    try { await p; } finally { lock.current = false; setOwn(false); }
  };
  return (
    <button {...rest} className={`${className}${on ? ' is-busy' : ''}`} disabled={disabled || on} aria-busy={on || undefined} onClick={click}>
      {on && <span className="btn-spin" aria-hidden="true" />}{on && busyText ? busyText : children}
    </button>
  );
}
export const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
export const Empty = ({ children }) => <p className="px-5 py-10 text-center text-[15px] text-mute">{children}</p>;

const TONES = { new: 'blue', queued: 'amber', sending: 'amber', contacted: 'amber', reviewing: 'amber', qualified: 'blue', shortlisted: 'blue', interview: 'blue', offered: 'blue', won: 'green', hired: 'green', sent: 'green', lost: 'gray', rejected: 'gray', spam: 'red', failed: 'red', suppressed: 'gray', 'not sent': 'red', 'daily limit': 'gray', 'waiting for you': 'amber', active: 'green', disabled: 'red' };
const CLS = {
  blue: 'bg-brand/10 text-link', amber: 'bg-tamber/15 text-[#8a5a00]', green: 'bg-ok/10 text-ok', red: 'bg-tred/10 text-[#b3121a]', gray: 'bg-chalk text-mute',
};
export const Badge = ({ v }) => <span className={`inline-block rounded-md px-2.5 py-1 text-[13px] font-semibold capitalize ${CLS[TONES[v] || 'gray']}`}>{v}</span>;
export const fmt = (d) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '-');
export function Pager({ page, pages, total, onPage }) {
  return (
    <div className="flex items-center justify-between gap-2 pt-4 text-sm text-mute">
      <span>{total} result{total === 1 ? '' : 's'}</span>
      <div className="flex items-center gap-3">
        <button className="btn-ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <span>Page {page} of {Math.max(pages, 1)}</span>
        <button className="btn-ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}
export function useDebounced(v, ms = 350) {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}
export const ErrorNote = ({ e }) => (e ? <p role="alert" className="rounded-lg border border-tred/30 bg-tred/5 px-4 py-3 text-[15px] text-ink">{e}</p> : null);
