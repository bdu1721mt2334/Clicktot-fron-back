import { useCallback, useEffect, useState } from 'react';
import { api, qs, download } from '../api';
import { Badge, Btn, Empty, ErrorNote, Pager, Spinner, fmt, useDebounced } from './ui.jsx';
import { useAuth } from '../auth.jsx';

export default function ResourcePage({ path, title, statuses, columns, fields, extraFilter, resume, top }) {
  const [f, setF] = useState({ q: '', status: '', from: '', to: '', page: 1, ...(extraFilter ? { [extraFilter.key]: '' } : {}) });
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [sel, setSel] = useState(null);
  const { user: me } = useAuth();
  const canDelete = me?.role === 'super_admin'; // only super admins may delete (backend enforces it too)
  const [del, setDel] = useState(null); const [delErr, setDelErr] = useState(''); const [delBusy, setDelBusy] = useState(false);
  const q = useDebounced(f.q);
  const query = { ...f, q, limit: 15 };
  const load = useCallback(() => {
    api(`/${path}?${qs(query)}`).then(setData).catch((e) => setErr(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, q, f.status, f.from, f.to, f.page, f[extraFilter?.key]]);
  useEffect(() => { setErr(''); load(); }, [load]);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v, page: k === 'page' ? v : 1 }));
  const exportQ = qs({ ...query, page: '', limit: '' });
  const confirmDelete = async () => {
    setDelBusy(true); setDelErr('');
    try {
      await api(`/${path}/${del._id}/delete`, { method: 'POST', toast: 'Deleted.' });
      if (sel?._id === del._id) setSel(null);
      setDel(null);
      if (data?.items.length === 1 && f.page > 1) set('page', f.page - 1); else load();
    } catch (e) { setDelErr(e.message); } finally { setDelBusy(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">{title}</h1>
        <div className="flex gap-2">
          <Btn className="btn-ghost" busyText="Exporting…" onClick={() => download(`/${path}/export?${exportQ}&format=csv`)}>Export CSV</Btn>
          <Btn className="btn-ghost" busyText="Exporting…" onClick={() => download(`/${path}/export?${exportQ}&format=xlsx`)}>Export Excel</Btn>
        </div>
      </div>
      {top?.(load)}
      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-6">
        <input className="input lg:col-span-2" placeholder="Search name, email, phone..." value={f.q} onChange={(e) => set('q', e.target.value)} />
        <select className="input" value={f.status} onChange={(e) => set('status', e.target.value)}>
          <option value="">All statuses</option>{statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
        {extraFilter && (
          <select className="input" value={f[extraFilter.key]} onChange={(e) => set(extraFilter.key, e.target.value)}>
            <option value="">{extraFilter.label}</option>{extraFilter.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        )}
        <label className="input input-date"><span>From</span><input type="date" value={f.from} max={f.to.slice(0, 10) || undefined} onChange={(e) => set('from', e.target.value)} /></label>
        <label className="input input-date"><span>To</span><input type="date" value={f.to.slice(0, 10)} min={f.from || undefined} onChange={(e) => set('to', e.target.value ? `${e.target.value}T23:59:59` : '')} /></label>
      </div>
      <ErrorNote e={err} />
      <div className="card overflow-x-auto !p-0">
        {!data ? <Spinner /> : !data.items.length ? <Empty>{query.q || f.status || f.from || f.to ? 'Nothing matches these filters.' : 'Nothing here yet.'}</Empty> : (
          <table className="w-full min-w-[640px]">
            <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Received</th>{canDelete && <th />}</tr></thead>
            <tbody>
              {data.items.map((row) => (
                <tr key={row._id} tabIndex={0} onClick={() => setSel(row)} onKeyDown={(e) => e.key === 'Enter' && setSel(row)} className="cursor-pointer hover:bg-chalk">
                  {columns.map((c) => <td key={c.key}>{c.key === 'status' ? (row.held ? <Badge v="waiting for you" /> : <Badge v={row.status} />) : row[c.key] || '-'}</td>)}
                  <td className="whitespace-nowrap text-mute">{fmt(row.createdAt)}</td>
                  {canDelete && (
                    <td className="w-10">
                      <button type="button" title="Delete" aria-label="Delete" className="rounded-sm p-1.5 text-mute hover:bg-tred/10 hover:text-tred"
                        onClick={(e) => { e.stopPropagation(); setDelErr(''); setDel(row); }} onKeyDown={(e) => e.stopPropagation()}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /></svg>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={(p) => set('page', p)} />}
      {del && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onClick={() => !delBusy && setDel(null)}>
          <div role="alertdialog" aria-modal="true" className="card w-full max-w-sm space-y-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="h-section">Delete this {path === 'applications' ? 'application' : 'enquiry'}?</h2>
            <p className="text-sm text-mute">
              <strong>{del.name || del.fullName}</strong> will be permanently deleted{resume ? ', including the uploaded resume,' : ''} along with its emails. This cannot be undone.
            </p>
            <ErrorNote e={delErr} />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" disabled={delBusy} onClick={() => setDel(null)}>Cancel</button>
              <Btn type="button" className="btn" style={{ background: '#f02028' }} busy={delBusy} busyText="Deleting…" onClick={confirmDelete}>Yes, delete</Btn>
            </div>
          </div>
        </div>
      )}
      {sel && <Drawer key={sel._id} item={sel} {...{ path, statuses, fields, resume }} onClose={() => setSel(null)} onChange={(u) => { setSel(u); load(); }} />}
    </div>
  );
}

function Drawer({ item, path, statuses, fields, resume, onClose, onChange }) {
  const [note, setNote] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const act = async (fn) => { setBusy(true); setErr(''); try { onChange(await fn()); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  // email and phone become tap-to-act links; everything else stays plain text
  const show = (k, v) => k === 'email' ? <a className="text-link hover:underline" href={`mailto:${v}`}>{v}</a>
    : k === 'phone' ? <a className="text-link hover:underline" href={`tel:${v}`}>{v}</a> : v;
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink/40" onClick={onClose}>
      <aside role="dialog" aria-modal="true" className="h-full w-full max-w-md space-y-5 overflow-y-auto bg-chalk p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate font-display text-2xl leading-tight text-ink">{item.name || item.fullName}</h2>
            <div className="mt-2"><Badge v={item.status} /></div>
          </div>
          <button className="btn-ghost shrink-0" onClick={onClose}>Close</button>
        </div>

        <dl className="card divide-y divide-rule !p-0">
          {fields.map(([k, label]) => item[k] ? (
            <div key={k} className="grid grid-cols-[96px_1fr] gap-4 px-4 py-3">
              <dt className="pt-0.5 text-xs font-semibold uppercase tracking-wide text-mute">{label}</dt>
              <dd className="min-w-0 whitespace-pre-wrap break-words text-[15px] text-ink">{show(k, item[k])}</dd>
            </div>) : null)}
        </dl>

        {resume && item.resume?.scan === 'skipped' && <p className="rounded-lg border border-tred/30 bg-tred/5 px-4 py-3 text-sm">This resume was not virus scanned. Scan it with your antivirus before opening it.</p>}
        {resume && item.resume && <Btn className="btn w-full" busyText="Downloading…" onClick={() => download(`/${path}/${item._id}/resume`)}><span className="min-w-0 break-words">Download resume ({item.resume.originalName})</span></Btn>}

        <div className="card space-y-2">
          <label htmlFor="drawer-status" className="block text-xs font-semibold uppercase tracking-wide text-mute">Status</label>
          <select id="drawer-status" className="input" value={item.status} disabled={busy} onChange={(e) => act(() => api(`/${path}/${item._id}`, { method: 'PATCH', body: { status: e.target.value }, toast: `Status changed to ${e.target.value}.` }))}>
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
          <ErrorNote e={err} />
        </div>

        <div className="card space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-mute">Notes</h3>
          {(item.notes || []).length > 0 && (
            <ul className="space-y-2">{item.notes.map((n, i) => <li key={i} className="rounded-lg bg-chalk p-3 text-[15px]">{n.text}<div className="mt-1 text-xs text-mute">{n.by} · {fmt(n.at)}</div></li>)}</ul>
          )}
          <textarea className="input" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an internal note" />
          <Btn className="btn w-full" disabled={busy || !note.trim()} busyText="Saving…" onClick={() => act(async () => { const u = await api(`/${path}/${item._id}/notes`, { method: 'POST', toast: 'Note added.', body: { text: note } }); setNote(''); return u; })}>Add note</Btn>
        </div>
      </aside>
    </div>
  );
}


