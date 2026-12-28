import { useCallback, useEffect, useState } from 'react';
import { api, qs } from '../api';
import { fail, ok } from '../toast.js';
import { Badge, Btn, Empty, ErrorNote, Pager, Spinner, fmt, useDebounced } from '../components/ui.jsx';

// what each email says in the list. Nothing says "queued": an email is sending, sent or failed
const label = (m) => (m.status === 'held' ? 'waiting for you' : m.status === 'queued' ? (m.lastError || Date.now() - new Date(m.updatedAt || m.createdAt) > 60e3 ? 'failed' : 'sending') : m.status);

export default function Emails() {
  const [f, setF] = useState({ q: '', status: '', page: 1 }); const [data, setData] = useState(null); const [err, setErr] = useState('');
  const q = useDebounced(f.q);
  const load = useCallback(() => api(`/emails?${qs({ ...f, q, limit: 20 })}`).then(setData).catch((e) => setErr(e.message)), [q, f.status, f.page]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  // while an email is on its way, look again every few seconds so "sending" turns into "sent" by itself
  const moving = data?.items.some((m) => label(m) === 'sending');
  useEffect(() => { if (!moving) return undefined; const t = setInterval(() => { if (!document.hidden) load(); }, 4000); return () => clearInterval(t); }, [moving, load]);
  // Retry sends at once, while the button waits. If it fails, the reason is in the "Last error" column
  const retry = async (id) => { try { await api(`/emails/${id}/send`, { method: 'POST', quiet: true }); ok('Email sent.'); } catch { fail('Email not sent. See "Last error".'); } await load(); window.dispatchEvent(new Event('held:changed')); };
  return (
    <div className="space-y-6">
      <h1 className="page-title">Email log</h1>
      <div className="card grid gap-3 sm:grid-cols-3">
        <input className="input" placeholder="Search recipient" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value, page: 1 })} />
        <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value, page: 1 })}>
          <option value="">All statuses</option><option value="sent">sent</option><option value="unsent">failed</option><option value="suppressed">suppressed</option><option value="held">waiting for you</option>
        </select>
      </div>
      <ErrorNote e={err} />
      <div className="card overflow-x-auto !p-0">
        {!data ? <Spinner /> : !data.items.length ? <Empty>No emails yet.</Empty> : (
          <table className="w-full min-w-[720px]">
            <thead><tr><th>To</th><th>Subject</th><th>Status</th><th>Tries</th><th>Last error</th><th>Created</th><th className="sticky right-0 !bg-[#f6f8fb]" /></tr></thead>
            <tbody>{data.items.map((m) => (
              <tr key={m._id} >
                <td>{m.to}</td><td className="max-w-56 truncate" title={m.subject}>{m.subject}</td><td className="whitespace-nowrap"><Badge v={label(m)} /></td><td>{m.attempts}</td>
                <td className="max-w-44 truncate text-mute" title={m.lastError}>{m.lastError || '-'}</td><td className="whitespace-nowrap text-mute">{fmt(m.createdAt)}</td>
                {/* the button stays at the right edge, so it is never cut off on a small screen */}
                <td className="sticky right-0 w-px bg-white !pl-3">{['failed', 'suppressed', 'waiting for you'].includes(label(m)) && <Btn className="btn-ghost whitespace-nowrap" busyText="Sending…" onClick={() => retry(m._id)}>{m.status === 'held' ? 'Send' : 'Retry'}</Btn>}</td>
              </tr>))}
            </tbody>
          </table>)}
      </div>
      {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={(page) => setF({ ...f, page })} />}
    </div>
  );
}
