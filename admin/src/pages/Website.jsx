import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { ErrorNote, Spinner, fmt } from '../components/ui.jsx';

// Website controls: tick what shows on the live website, untick what should disappear, then Confirm.
// The website reads this within about a minute (visitors who already have the page open see it on their next visit).
function Group({ title, help, items, hidden, setHidden }) {
  const shown = items.length - hidden.length;
  const toggle = (id) => setHidden(hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id]);
  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        <span className="text-sm text-mute">{shown} of {items.length} showing</span>
      </div>
      <p className="text-[15px] text-mute">{help}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" onClick={() => setHidden([])}>Show all</button>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((it) => {
          const on = !hidden.includes(it.id);
          const last = on && shown === 1; // at least one must stay visible
          return (
            <li key={it.id}>
              <label className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors ${on ? 'border-[#0a84ff]/40 bg-[#0a84ff]/5' : 'border-rule bg-transparent opacity-70'} ${last ? 'cursor-not-allowed' : ''}`}>
                <input type="checkbox" className="h-5 w-5 accent-[#0a84ff]" checked={on} disabled={last} onChange={() => toggle(it.id)} />
                <span className="flex-1 font-medium">{it.title}</span>
                <span className={`text-xs font-semibold ${on ? 'text-ok' : 'text-mute'}`}>{on ? 'Showing' : 'Hidden'}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function Website() {
  const [data, setData] = useState(null);
  const [roles, setRoles] = useState([]);
  const [services, setServices] = useState([]);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api('/site-settings').then((d) => { setData(d); setRoles(d.hiddenRoles); setServices(d.hiddenServices); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const changed = useMemo(() => data && (!same(roles, data.hiddenRoles) || !same(services, data.hiddenServices)), [data, roles, services]);

  const confirm = async () => {
    setErr(''); setNote(''); setBusy(true);
    try {
      const r = await api('/site-settings', { method: 'PUT', body: { hiddenRoles: roles, hiddenServices: services } });
      setData({ ...data, ...r });
      setNote('Saved. The website shows these changes within about a minute.');
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  if (!data && !err) return <Spinner />;
  return (
    <div className="space-y-6 pb-24">
      <h1 className="page-title">Website</h1>
      <p className="text-[15px] text-mute">Tick what should show on the website. Untick to hide it. Nothing changes on the website until you press <b>Confirm</b>.</p>
      <ErrorNote e={err} />
      {data && (
        <>
          <Group title="Career cards" help="The job cards on the Career page." items={data.roles} hidden={roles} setHidden={setRoles} />
          <Group title="Home page service cards" help="The 10 cards in the home page service orbit (The Autonomous Growth Stack)." items={data.services} hidden={services} setHidden={setServices} />
          <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-rule bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
            <button className="btn" disabled={!changed || busy} onClick={confirm}>{busy ? 'Saving' : 'Confirm'}</button>
            <button className="btn-ghost" disabled={!changed || busy} onClick={() => { setRoles(data.hiddenRoles); setServices(data.hiddenServices); setNote(''); }}>Undo changes</button>
            <span className="text-sm text-mute">
              {changed ? 'You have unsaved changes.' : note || (data.updatedAt ? `Last saved ${fmt(data.updatedAt)}${data.updatedBy ? ` by ${data.updatedBy}` : ''}` : 'Everything is showing.')}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
