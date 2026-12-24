import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth.jsx';
import { Badge, ErrorNote, Icon, Spinner, fmt } from '../components/ui.jsx';

const BLUE = '#0070f8', AMBER = '#f8a000', NAVY = '#003898', RED = '#f02028', GREEN = '#1b7f46', GREY = '#9aa3b0';
const dayKey = (i) => new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10);
const short = (d) => new Date(d).toLocaleDateString([], { day: 'numeric', month: 'short' });
const get = (rows, k) => rows?.find((x) => x._id === k)?.n || 0;
const series30 = (perDay) => [...Array(30)].map((_, i) => perDay.find((x) => x._id === dayKey(i))?.n || 0);

const Panel = ({ title, action, children, className = '' }) => (
  <section className={`card min-w-0 ${className}`}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><h2 className="h-section">{title}</h2>{action}</div>
    {children}
  </section>
);
const More = ({ to, children }) => <Link to={to} className="inline-flex items-center gap-1 text-sm font-semibold text-link hover:underline">{children}<Icon name="arrow" size={15} /></Link>;

function Spark({ vals, color }) {
  const max = Math.max(1, ...vals);
  const d = vals.map((n, i) => `${i ? 'L' : 'M'}${(i / 29) * 100},${28 - (n / max) * 24 - 2}`).join(' ');
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="h-9 w-full overflow-visible" aria-hidden="true">
      <path d={`${d} L100,28 L0,28 Z`} fill={color} fillOpacity="0.1" />
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Kpi({ icon, color, label, value, sub, extra }) {
  return (
    <div className="card !p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-medium text-mute">{label}</div>
          <div className="mt-1 text-[2rem] font-bold leading-none tracking-tight">{value}</div>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `${color}1a`, color }}><Icon name={icon} size={22} /></div>
      </div>
      <div className="mt-3 text-[13px] text-mute">{sub}</div>
      {extra && <div className="mt-3">{extra}</div>}
    </div>
  );
}

function Trend({ lines }) {
  const days = useMemo(() => [...Array(30)].map((_, i) => dayKey(i)), []);
  const max = Math.ceil(Math.max(4, ...lines.flatMap((l) => l.vals)) / 2) * 2;
  const [hover, setHover] = useState(null);
  const box = useRef(null);
  const pt = (i, n) => [(i / 29) * 100, 100 - (n / max) * 100];
  const move = (e) => { const r = box.current.getBoundingClientRect(); setHover(Math.max(0, Math.min(29, Math.round(((e.clientX - r.left) / r.width) * 29)))); };
  const summary = lines.map((l) => `${l.name}: ${l.vals.reduce((a, b) => a + b, 0)}`).join('. ');
  const flip = hover != null && hover > 20;
  return (
    <div className="ml-8">
      <div className="relative">
        <div className="pointer-events-none absolute -left-8 inset-y-0 flex w-6 flex-col justify-between text-right text-xs leading-none text-mute" aria-hidden="true"><span>{max}</span><span>{max / 2}</span><span>0</span></div>
        <div ref={box} className="relative h-60 touch-pan-y" onPointerMove={move} onPointerLeave={() => setHover(null)} role="img" aria-label={`Daily counts for the last 30 days. ${summary}`}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="reveal absolute inset-0 h-full w-full overflow-visible">
            {[0, 50, 100].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#e3e8f0" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray={y === 100 ? '' : '4 4'} />)}
            {lines.map((l, li) => {
              const d = l.vals.map((n, i) => `${i ? 'L' : 'M'}${pt(i, n).join(',')}`).join(' ');
              return <g key={l.name}>{li === 0 && <path d={`${d} L100,100 L0,100 Z`} fill={l.color} fillOpacity="0.08" />}<path d={d} fill="none" stroke={l.color} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></g>;
            })}
          </svg>
          {hover != null && <>
            <div className="pointer-events-none absolute inset-y-0 w-px bg-ink/25" style={{ left: `${(hover / 29) * 100}%` }} />
            {lines.map((l) => { const [x, y] = pt(hover, l.vals[hover]); return <i key={l.name} className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper" style={{ left: `${x}%`, top: `${y}%`, background: l.color }} />; })}
            <div className={`pointer-events-none absolute top-1 z-10 min-w-[8.5rem] rounded-lg border border-rule bg-paper px-3 py-2 text-sm shadow-lg ${flip ? '-translate-x-[calc(100%+12px)]' : 'translate-x-3'}`} style={{ left: `${(hover / 29) * 100}%` }}>
              <div className="mb-1 font-semibold">{short(days[hover])}</div>
              {lines.map((l) => <div key={l.name} className="flex items-center justify-between gap-4"><span className="inline-flex items-center gap-2 text-mute"><i className="h-2 w-2 rounded-full" style={{ background: l.color }} />{l.name}</span><b>{l.vals[hover]}</b></div>)}
            </div>
          </>}
        </div>
      </div>
      <div className="mt-2 flex justify-between text-xs text-mute" aria-hidden="true"><span>{short(days[0])}</span><span>{short(days[14])}</span><span>{short(days[29])}</span></div>
    </div>
  );
}

const ORDER = { enq: ['new', 'contacted', 'qualified', 'won', 'lost', 'spam'], app: ['new', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'] };
const STAGE = { new: BLUE, contacted: AMBER, qualified: '#6b8fd6', reviewing: AMBER, shortlisted: '#6b8fd6', interview: NAVY, offered: '#2f62c4', won: GREEN, hired: GREEN, lost: GREY, rejected: GREY, spam: RED };
function Pipeline({ rows, order }) {
  const total = rows.reduce((s, r) => s + r.n, 0) || 1;
  const list = order.map((k) => ({ k, n: get(rows, k) }));
  const max = Math.max(1, ...list.map((r) => r.n));
  return (
    <ul className="space-y-3.5">
      {list.map((r) => (
        <li key={r.k}>
          <div className="mb-1.5 flex items-baseline justify-between text-[15px]"><span className="capitalize">{r.k}</span><span><b>{r.n}</b> <span className="text-mute">· {Math.round((r.n / total) * 100)}%</span></span></div>
          <div className="h-2 rounded-full bg-chalk"><div className="h-full rounded-full" style={{ width: `${(r.n / max) * 100}%`, background: STAGE[r.k] }} /></div>
        </li>))}
    </ul>
  );
}

function Ranked({ rows, color }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ol className="space-y-3.5">
      {rows.map((r, i) => (
        <li key={r._id} className="flex items-center gap-4">
          <span className="w-5 text-sm font-semibold text-mute">{i + 1}</span>
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex justify-between gap-3 text-[15px]"><span className="truncate">{r._id || 'Not specified'}</span><b>{r.n}</b></div>
            <div className="h-2 rounded-full bg-chalk"><div className="h-full rounded-full" style={{ width: `${(r.n / max) * 100}%`, background: color }} /></div>
          </div>
        </li>))}
      {!rows.length && <li className="text-mute">Nothing here yet.</li>}
    </ol>
  );
}

function Latest({ rows, nameKey, subKey }) {
  if (!rows) return <Spinner />;
  if (!rows.length) return <p className="py-6 text-center text-[15px] text-mute">Nothing yet. New submissions will appear here.</p>;
  return (
    <ul className="-my-1 divide-y divide-rule">
      {rows.map((r) => (
        <li key={r._id} className="flex items-center gap-3 py-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-chalk text-sm font-bold text-navy">{(r[nameKey] || '?')[0].toUpperCase()}</div>
          <div className="min-w-0 flex-1"><div className="truncate font-semibold">{r[nameKey]}</div><div className="truncate text-sm text-mute">{r[subKey] || '-'} · {fmt(r.createdAt)}</div></div>
          <Badge v={r.status} />
        </li>))}
    </ul>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  const [enq, setEnq] = useState(null); const [apps, setApps] = useState(null);
  useEffect(() => {
    api('/analytics').then((r) => {
      setD(r);
      if (r.enquiries) api('/enquiries?limit=5').then((x) => setEnq(x.items)).catch(() => setEnq([]));
      if (r.applications) api('/applications?limit=5').then((x) => setApps(x.items)).catch(() => setApps([]));
    }).catch((e) => setErr(e.message));
  }, []);
  if (err) return <ErrorNote e={err} />;
  if (!d) return <Spinner />;
  const { enquiries: e, applications: a, emails } = d;
  const em = (s) => get(emails, s);
  const failed = em('failed') + em('queued');
  const name = (user.email || '').split('@')[0].split(/[._-]+/)[0].replace(/^\w/, (c) => c.toUpperCase());
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const eV = e && series30(e.perDay), aV = a && series30(a.perDay);
  const lines = [e && { name: 'Enquiries', color: BLUE, vals: eV }, a && { name: 'Applications', color: AMBER, vals: aV }].filter(Boolean);
  const todo = [
    e?.held > 0 && { to: '/enquiries', n: e.held, text: 'Tried more than 3 times. Send or not?', color: AMBER, icon: 'alert' },
    e && get(e.status, 'new') > 0 && { to: '/enquiries', n: get(e.status, 'new'), text: 'New enquiries to follow up', color: BLUE, icon: 'enquiries' },
    a && get(a.status, 'new') > 0 && { to: '/applications', n: get(a.status, 'new'), text: 'Applications to review', color: AMBER, icon: 'applications' },
    failed > 0 && { to: '/emails', n: failed, text: 'Emails that failed to send', color: RED, icon: 'alert' },
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">{greet}, {name}</h1>
          <p className="mt-1.5 text-[15px] text-mute">Here is how ClickTots has done over the last 30 days.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {e && <Link to="/enquiries" className="btn">View enquiries</Link>}
          {a && <Link to="/applications" className="btn-ghost">View applications</Link>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {e && <Kpi icon="enquiries" color={BLUE} label="Enquiries" value={e.total} sub={<><b className="text-ink">{e.last30}</b> in the last 30 days</>} extra={<Spark vals={eV} color={BLUE} />} />}
        {e && <Kpi icon="trophy" color={GREEN} label="Win rate" value={`${e.winRate}%`} sub="of all enquiries ended in a win" extra={<div className="h-2 rounded-full bg-chalk"><div className="h-full rounded-full" style={{ width: `${Math.min(100, e.winRate)}%`, background: GREEN }} /></div>} />}
        {a && <Kpi icon="applications" color={AMBER} label="Applications" value={a.total} sub={<><b className="text-ink">{a.last30}</b> in the last 30 days · {get(a.status, 'hired')} hired</>} extra={<Spark vals={aV} color={AMBER} />} />}
        {emails && <Kpi icon={failed ? 'alert' : 'send'} color={failed ? RED : NAVY} label="Emails sent" value={em('sent')} sub={failed ? <span className="font-semibold text-[#b3121a]">{failed} failed. Open the email log to retry.</span> : 'All emails are sent'} />}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Panel title="Enquiries and applications" action={<span className="flex gap-4 text-sm">{lines.map((l) => <span key={l.name} className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: l.color }} />{l.name}</span>)}</span>}>
          <Trend lines={lines} />
        </Panel>
        <Panel title="Needs attention">
          {todo.length ? (
            <ul className="-my-1 divide-y divide-rule">
              {todo.map((t) => (
                <li key={t.text}><Link to={t.to} className="group flex items-center gap-3 py-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg" style={{ background: `${t.color}1a`, color: t.color }}><Icon name={t.icon} size={19} /></span>
                  <span className="flex-1 text-[15px] leading-snug group-hover:underline">{t.text}</span>
                  <span className="text-xl font-bold">{t.n}</span>
                </Link></li>))}
            </ul>
          ) : <p className="py-4 text-[15px] text-mute">Everything is up to date. New items will show up here.</p>}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {e && <Panel title="Enquiry pipeline"><Pipeline rows={e.status} order={ORDER.enq} /></Panel>}
        {a && <Panel title="Hiring pipeline"><Pipeline rows={a.status} order={ORDER.app} /></Panel>}
        {e && <Panel title="Most requested services"><Ranked rows={e.services} color={BLUE} /></Panel>}
        {a && <Panel title="Roles people apply for"><Ranked rows={a.roles} color={AMBER} /></Panel>}
        {e && <Panel title="Latest enquiries" action={<More to="/enquiries">View all</More>}><Latest rows={enq} nameKey="name" subKey="service" /></Panel>}
        {a && <Panel title="Latest applications" action={<More to="/applications">View all</More>}><Latest rows={apps} nameKey="fullName" subKey="roleTitle" /></Panel>}
      </div>
    </div>
  );
}
