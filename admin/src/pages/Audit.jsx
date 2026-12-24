import { useEffect, useState } from 'react';
import { api, qs } from '../api';
import { Btn, ErrorNote, Pager, Spinner, fmt, useDebounced } from '../components/ui.jsx';

const ACTIONS = {
  login: 'Signed in', 'login.denied': 'Sign-in refused', logout: 'Signed out',
  'enquiries.status': 'Changed an enquiry status', 'enquiries.note': 'Added a note to an enquiry', 'enquiries.export': 'Exported enquiries', 'enquiries.delete': 'Deleted an enquiry', 'enquiries.allow': 'Allowed an extra enquiry (over 3 a day)', 'enquiries.refuse': 'Refused an extra enquiry (over 3 a day)',
  'applications.status': 'Changed an application status', 'applications.note': 'Added a note to an application', 'applications.export': 'Exported applications',
  'applications.delete': 'Deleted an application', 'applications.resume.download': 'Downloaded a resume',
  'emails.retry': 'Sent an email again',
  'users.create': 'Added an admin user', 'users.update': 'Changed an admin user', 'users.revoke': 'Signed a user out everywhere',
  'audit.purge': 'Deleted old audit logs',
};
const WHY = { unverified: 'email not verified', 'not-approved': 'email not on the approved list', mfa: 'second step missing', 'uid-mismatch': 'account does not match' };
const ROLE = { super_admin: 'Super admin', hr: 'HR', sales: 'Sales' };
const about = (a) => (a.targetLabel ? a.targetLabel : a.action.endsWith('.export') ? (a.targetType === 'applications' ? 'All applications' : 'All enquiries') : a.targetType === 'audit' ? 'Audit log' : a.targetType === 'auth' ? '-' : a.targetId ? `${a.targetType} record` : '-');
const details = (a) => {
  const m = a.meta || {};
  if (a.action.endsWith('.status')) return `New status: ${m.status}`;
  if (a.action.endsWith('.export')) return `${m.count ?? '?'} rows as ${String(m.format || '').toUpperCase()}`;
  if (a.action === 'users.create') return `${m.email} as ${ROLE[m.role] || m.role}`;
  if (a.action === 'users.update') return Object.entries(m).map(([k, v]) => `${k}: ${ROLE[v] || v}`).join(', ');
  if (a.action === 'audit.purge') return `Older than ${m.olderThanDays} days (${m.deleted} entries removed)`;
  if (a.action === 'login.denied') return `Reason: ${WHY[m.why] || m.why || 'not allowed'}`;
  return '';
};
const where = (ip) => (['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(ip) ? 'This computer (local)' : ip);

export default function Audit() {
  const [q, setQ] = useState(''); const [page, setPage] = useState(1); const [data, setData] = useState(null); const [err, setErr] = useState('');
  const [tick, setTick] = useState(0); const [days, setDays] = useState(90); const [ask, setAsk] = useState(false); const [busy, setBusy] = useState(false); const [note, setNote] = useState('');
  const dq = useDebounced(q);
  useEffect(() => { api(`/audit?${qs({ q: dq, page, limit: 25 })}`).then(setData).catch((e) => setErr(e.message)); }, [dq, page, tick]);
  const purge = async () => {
    setBusy(true); setErr(''); setNote('');
    try {
      const r = await api('/audit/purge', { method: 'POST', body: { days }, toast: 'Old audit logs removed.' });
      setNote(`Deleted ${r.deleted} log entries older than ${days} days.`);
      setPage(1); setTick((t) => t + 1);
    } catch (e) { setErr(e.message); } finally { setBusy(false); setAsk(false); }
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">Audit log</h1>
        <div className="flex items-center gap-2">
          <select className="input w-44" aria-label="Delete logs older than" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {[30, 90, 180, 365].map((d) => <option key={d} value={d}>Older than {d} days</option>)}
          </select>
          <button type="button" className="btn-ghost gap-2 hover:text-tred" onClick={() => setAsk(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /></svg>
            Delete old logs
          </button>
        </div>
      </div>
      <input className="input max-w-sm" placeholder="Search actor or action" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      <ErrorNote e={err} />
      {note && <p className="text-sm text-ok">{note}</p>}
      <div className="card overflow-x-auto !p-0">
        {!data ? <Spinner /> : (
          <table className="w-full min-w-[860px]"><thead><tr><th>When</th><th>Who</th><th>What happened</th><th>About</th><th>Details</th><th>From</th></tr></thead>
            <tbody>{data.items.map((a) => (
              <tr key={a._id} >
                <td className="whitespace-nowrap">{fmt(a.at)}</td>
                <td>{a.actorEmail || '-'}<div className="text-xs text-mute">{ROLE[a.actorRole] || a.actorRole}</div></td>
                <td className="font-medium">{ACTIONS[a.action] || a.action}</td>
                <td>{about(a)}</td>
                <td className="text-sm text-mute">{details(a) || '-'}</td>
                <td className="text-xs text-mute">{where(a.ip)}</td>
              </tr>))}</tbody></table>)}
      </div>
      {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      {ask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onClick={() => !busy && setAsk(false)}>
          <div role="alertdialog" aria-modal="true" className="card w-full max-w-sm space-y-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="h-section">Delete old audit logs?</h2>
            <p className="text-sm text-mute">All entries <strong>older than {days} days</strong> will be permanently deleted. Newer entries stay. The deletion itself is recorded in the log. This cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" disabled={busy} onClick={() => setAsk(false)}>Cancel</button>
              <Btn type="button" className="btn" style={{ background: '#f02028' }} busy={busy} busyText="Deleting…" onClick={purge}>Yes, delete</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}