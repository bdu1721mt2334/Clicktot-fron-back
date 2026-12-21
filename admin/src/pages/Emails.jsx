import { useCallback, useEffect, useState } from 'react';
import { api, qs } from '../api';
import { Badge, ErrorNote, Pager, Spinner, fmt, useDebounced } from '../components/ui.jsx';

export default function Emails() {
  const [f, setF] = useState({ q: '', status: '', page: 1 }); const [data, setData] = useState(null); const [err, setErr] = useState('');
  const q = useDebounced(f.q);
  const load = useCallback(() => api(`/emails?${qs({ ...f, q, limit: 20 })}`).then(setData).catch((e) => setErr(e.message)), [q, f.status, f.page]); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  const retry = async (id) => { try { await api(`/emails/${id}/retry`, { method: 'POST', toast: 'Email will be sent again.' }); load(); } catch (e) { setErr(e.message); } };
  return (
    <div className="space-y-6">
      <h1 className="page-title">Email log</h1>
      <div className="card grid gap-3 sm:grid-cols-3">
        <input className="input" placeholder="Search recipient" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value, page: 1 })} />
        <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value, page: 1 })}>
          <option value="">All statuses</option>{['queued', 'sending', 'sent', 'failed', 'suppressed'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <ErrorNote e={err} />
      <div className="card overflow-x-auto !p-0">
        {!data ? <Spinner /> : (
          <table className="w-full min-w-[720px]">
            <thead><tr><th>To</th><th>Subject</th><th>Status</th><th>Tries</th><th>Last error</th><th>Created</th><th /></tr></thead>
            <tbody>{data.items.map((m) => (
              <tr key={m._id} >
                <td>{m.to}</td><td className="max-w-xs truncate">{m.subject}</td><td><Badge v={m.status} /></td><td>{m.attempts}</td>
                <td className="max-w-xs truncate text-mute" title={m.lastError}>{m.lastError || '-'}</td><td className="whitespace-nowrap text-mute">{fmt(m.createdAt)}</td>
                <td>{['failed', 'suppressed'].includes(m.status) && <button className="btn-ghost" onClick={() => retry(m._id)}>Retry</button>}</td>
              </tr>))}
              {!data.items.length && <tr><td colSpan={7} className="py-8 text-center text-mute">No emails yet.</td></tr>}
            </tbody>
          </table>)}
      </div>
      {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={(page) => setF({ ...f, page })} />}
    </div>
  );
}
