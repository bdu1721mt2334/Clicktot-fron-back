import { useCallback, useEffect, useState } from 'react';
import { api, qs } from '../api';
import { Badge, Btn, Empty, ErrorNote, Pager, Spinner, fmt, useDebounced } from '../components/ui.jsx';

// what each email says in the list: Sent, Sending, Not sent, Waiting for you or Daily limit
const label = (m) => (m.status === 'held' ? 'waiting for you' : m.status === 'suppressed' ? 'daily limit' : m.status === 'failed' ? 'not sent'
  : m.status === 'queued' ? (m.lastError || Date.now() - new Date(m.updatedAt || m.createdAt) > 60e3 ? 'not sent' : 'sending') : m.status);

export default function Emails() {
  const [f, setF] = useState({ q: '', status: '', page: 1 }); const [data, setData] = useState(null); const [err, setErr] = useState('');
  const q = useDebounced(f.q);
  const load = useCallback(() => api(`/emails?${qs({ ...f, q, limit: 20 })}`).then(setData).catch((e) => setErr(e.message)), [q, f.status, f.page]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  // while an email is on its way, look again every few seconds so "sending" turns into "sent" by itself
  const moving = data?.items.some((m) => label(m) === 'sending');
  useEffect(() => { if (!moving) return undefined; const t = setInterval(() => { if (!document.hidden) load(); }, 4000); return () => clearInterval(t); }, [moving, load]);
  // sends while the button waits: it answers "Email sent" or the reason it could not be sent
  const send = async (id) => { try { await api(`/emails/${id}/send`, { method: 'POST', toast: 'Email sent.' }); } catch { /* the notification shows the reason */ } await load(); window.dispatchEvent(new Event('held:changed')); };
  return (
    <div className="space-y-6">
      <h1 className="page-title">Email log</h1>
      <div className="card grid gap-3 sm:grid-cols-3">
        <input className="input" placeholder="Search recipient" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value, page: 1 })} />
        <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value, page: 1 })}>
          <option value="">All statuses</option><option value="sent">Sent</option><option value="unsent">Not sent</option><option value="held">Waiting for you</option><option value="suppressed">Daily limit</option>
        </select>
      </div>
      <ErrorNote e={err} />
      <div className="card overflow-x-auto !p-0">
        {!data ? <Spinner /> : !data.items.length ? <Empty>No emails yet.</Empty> : (
          <table className="w-full min-w-[960px]">
            <thead><tr><th>To</th><th>Subject</th><th>Status</th><th /><th>Tries</th><th>Reason</th><th>Created</th></tr></thead>
            <tbody>{data.items.map((m) => (
              <tr key={m._id} >
                <td>{m.to}</td><td className="max-w-xs truncate" title={m.subject}>{m.subject}</td><td className="whitespace-nowrap"><Badge v={label(m)} /></td><td>{['not sent', 'daily limit', 'waiting for you'].includes(label(m)) && <Btn className="btn-ghost whitespace-nowrap" busyText="Sending…" onClick={() => send(m._id)}>Send now</Btn>}</td><td>{m.attempts}</td>
                <td className="min-w-64 max-w-sm text-sm text-mute">{m.lastError || '-'}</td><td className="whitespace-nowrap text-mute">{fmt(m.createdAt)}</td>
              </tr>))}
            </tbody>
          </table>)}
      </div>
      {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={(page) => setF({ ...f, page })} />}
    </div>
  );
}
