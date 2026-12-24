import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { Badge, Btn, ErrorNote, Icon, Spinner, fmt } from '../components/ui.jsx';
import { useAuth } from '../auth.jsx';

const ROLES = ['super_admin', 'hr', 'sales'];
export default function Users() {
  const { user: me } = useAuth();
  const [note, setNote] = useState(''); const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  const [items, setItems] = useState(null); const [err, setErr] = useState(''); const [inv, setInv] = useState({ email: '', password: '', role: 'sales' });
  const load = useCallback(() => api('/users').then((d) => setItems(d.items)).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const run = async (fn) => { setErr(''); try { await fn(); await load(); } catch (e) { setErr(e.message); } };
  const create = async () => {
    setNote(''); setBusy(true);
    await run(async () => {
      const r = await api('/users', { method: 'POST', body: inv, toast: 'User created.' });
      setNote(r.firebase === 'existing'
        ? `${r.email} already had a login. It now uses the password you set, and they can sign in.`
        : `${r.email} can sign in now. No email was sent, so give them the password yourself.`);
      setInv({ ...inv, email: '', password: '' }); setShow(false);
    });
    setBusy(false);
  };
  return (
    <div className="space-y-6">
      <h1 className="page-title">Users &amp; roles</h1>
      <form className="card flex flex-wrap items-end gap-3" autoComplete="off" onSubmit={(e) => { e.preventDefault(); create(); }}>
        <div className="w-full sm:w-72">
          <label htmlFor="new-email" className="mb-1.5 block text-sm font-semibold">Email address</label>
          <input id="new-email" className="input" type="email" required autoComplete="off" placeholder="name@clicktots.com" value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} />
        </div>
        <div className="w-full sm:w-72">
          <label htmlFor="new-password" className="mb-1.5 block text-sm font-semibold">Password</label>
          <div className="relative">
            <input id="new-password" className="input !pr-12" type={show ? 'text' : 'password'} required minLength={8} maxLength={128} autoComplete="new-password" placeholder="At least 8 characters" value={inv.password} onChange={(e) => setInv({ ...inv, password: e.target.value })} />
            <button type="button" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-mute hover:text-ink" onClick={() => setShow(!show)}><Icon name={show ? 'eyeoff' : 'eye'} size={18} /></button>
          </div>
        </div>
        <div className="w-full sm:w-40">
          <label htmlFor="new-role" className="mb-1.5 block text-sm font-semibold">Role</label>
          <select id="new-role" className="input" value={inv.role} onChange={(e) => setInv({ ...inv, role: e.target.value })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
        </div>
        <Btn busy={busy} busyText="Creating…">Create user</Btn>
      </form>
      <ErrorNote e={err} />
      {note && <p className="text-sm text-ok">{note}</p>}
      <div className="card overflow-x-auto !p-0">
        {!items ? <Spinner /> : (
          <table className="w-full min-w-[860px]"><thead><tr><th>Email</th><th>Role</th><th>Status</th><th>Last login</th><th /></tr></thead>
            <tbody>{items.map((u) => (
              <tr key={u._id} >
                <td>{u.email}</td>
                <td><select className="input w-36" value={u.role} onChange={(e) => run(() => api(`/users/${u._id}`, { method: 'PATCH', body: { role: e.target.value }, toast: `Role changed to ${e.target.value}.` }))}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></td>
                <td><Badge v={u.status} /></td><td className="whitespace-nowrap text-mute">{fmt(u.lastLoginAt)}</td>
                <td className="space-x-2 whitespace-nowrap">
                  <Btn className="btn-ghost" busyText="Saving…" disabled={u.email === me.email} onClick={() => run(() => api(`/users/${u._id}`, { method: 'PATCH', body: { status: u.status === 'active' ? 'disabled' : 'active' }, toast: u.status === 'active' ? `${u.email} is disabled.` : `${u.email} is enabled.` }))}>{u.status === 'active' ? 'Disable' : 'Enable'}</Btn>
                  <Btn className="btn-ghost" busyText="Revoking…" disabled={!u.uid} onClick={() => run(() => api(`/users/${u._id}/revoke`, { method: 'POST', toast: 'Sessions revoked: they must sign in again.' }))}>Revoke sessions</Btn>
                </td>
              </tr>))}</tbody></table>)}
      </div>
    </div>
  );
}