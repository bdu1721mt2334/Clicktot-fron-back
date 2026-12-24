import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Icon, Logo, nth } from './ui.jsx';
import { useHeld } from '../held.js';
import { info } from '../toast.js';

const NAV = [
  { group: 'Main', items: [['/', 'Overview', 'overview', ['super_admin', 'hr', 'sales']]] },
  { group: 'Work', items: [
    ['/enquiries', 'Enquiries', 'enquiries', ['super_admin', 'sales']],
    ['/applications', 'Applications', 'applications', ['super_admin', 'hr']],
    ['/jobs', 'Job openings', 'jobs', ['super_admin', 'hr']],
    ['/emails', 'Email log', 'emails', ['super_admin', 'hr', 'sales']],
  ] },
  { group: 'Admin', items: [
    ['/website', 'Website', 'website', ['super_admin']],
    ['/users', 'Users and roles', 'users', ['super_admin']],
    ['/audit', 'Audit log', 'audit', ['super_admin']],
  ] },
];
const TITLES = { '/': 'Overview', '/enquiries': 'Enquiries', '/applications': 'Applications', '/emails': 'Email log', '/users': 'Users and roles', '/audit': 'Audit log', '/website': 'Website', '/jobs': 'Job openings' };
const roleLabel = (r) => ({ super_admin: 'Super admin', hr: 'HR', sales: 'Sales' }[r] || r);

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  // someone wrote a 4th, 5th… time today: tell the admin once, and keep a number beside "Enquiries"
  const held = useHeld(['super_admin', 'sales'].includes(user.role));
  const told = useRef(new Set());
  useEffect(() => {
    const fresh = held.filter((h) => !told.current.has(h._id));
    fresh.forEach((h) => told.current.add(h._id));
    if (fresh.length === 1) info(`${fresh[0].name}: ${nth(fresh[0].tryNo)} try today. Open Enquiries to send or not.`);
    else if (fresh.length) info(`${fresh.length} enquiries need your OK. Open Enquiries to send or not.`);
  }, [held]);
  const initial = (user.email || '?')[0].toUpperCase();
  const today = new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const rail = (
    <div className="flex h-full flex-col text-white">
      <div className="flex h-[4.5rem] shrink-0 items-center bg-paper px-6"><Logo className="h-11" /></div>
      <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-7" aria-label="Main">
        {NAV.map(({ group, items }) => {
          const vis = items.filter(([, , , r]) => r.includes(user.role));
          if (!vis.length) return null;
          return (
            <div key={group}>
              <div className="mb-2 px-3 text-xs font-semibold text-white/45">{group}</div>
              <ul className="space-y-1">
                {vis.map(([to, label, icon]) => (
                  <li key={to}>
                    <NavLink to={to} end={to === '/'} className={({ isActive }) => `relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15.5px] font-medium transition-colors ${isActive ? 'bg-white/12 text-white' : 'text-white/70 hover:bg-white/7 hover:text-white'}`}>
                      {({ isActive }) => <>
                        {isActive && <span className="absolute -left-4 top-2 bottom-2 w-1 rounded-r bg-brand" />}
                        <Icon name={icon} size={20} className={isActive ? 'text-[#5aa8ff]' : ''} />{label}
                        {to === '/enquiries' && held.length > 0 && <span className="ml-auto rounded-full bg-tamber px-2 py-0.5 text-xs font-bold text-ink">{held.length}</span>}
                      </>}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand text-base font-bold">{initial}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold" title={user.email}>{user.email}</div>
            <div className="text-xs text-white/60">{roleLabel(user.role)}</div>
          </div>
          <button onClick={logout} title="Sign out" aria-label="Sign out" className="rounded-lg p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"><Icon name="logout" size={19} /></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 bg-side lg:block">{rail}</aside>
      {open && <div className="fixed inset-0 z-40 bg-ink/50 lg:hidden" onClick={() => setOpen(false)} />}
      <aside id="mobile-rail" aria-hidden={!open} className={`fixed inset-y-0 left-0 z-50 w-64 max-w-[85vw] bg-side transition-transform duration-200 lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}>{rail}</aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-rule bg-paper px-4 md:px-8">
          <button className="btn-ghost !p-2 lg:hidden" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-rail" onClick={() => setOpen(true)}><Icon name="menu" /></button>
          <nav aria-label="Breadcrumb" className="min-w-0 truncate text-[15px] text-mute">ClickTots <span className="mx-1.5 text-rule">/</span> <span className="font-semibold text-ink">{TITLES[pathname] || 'Admin'}</span></nav>
          <div className="ml-auto hidden text-sm text-mute sm:block">{today}</div>
        </header>
        <main className="min-w-0 flex-1 px-4 py-7 md:px-8 md:py-9"><div className="mx-auto max-w-7xl"><Outlet /></div></main>
        <footer className="px-8 pb-6 text-xs text-mute">© {new Date().getFullYear()} ClickTots Technologies</footer>
      </div>
    </div>
  );
}
