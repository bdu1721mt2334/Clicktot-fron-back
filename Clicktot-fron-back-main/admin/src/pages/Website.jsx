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

// Choose which services (up to `max`) appear in the home page service orbit.
function Pick({ items, chosen, setChosen, max }) {
  const full = chosen.length >= max;
  const toggle = (id) => setChosen(chosen.includes(id) ? chosen.filter((x) => x !== id) : full ? chosen : [...chosen, id]);
  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Home page services</h2>
        <span className={`text-sm font-semibold ${full ? 'text-ok' : 'text-mute'}`}>{chosen.length} of {max} chosen</span>
      </div>
      <p className="text-[15px] text-mute">Pick up to {max} of your services for the home page service orbit (The Autonomous Growth Stack). Each card opens that service's page. They show in the order you tick them.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" disabled={!chosen.length} onClick={() => setChosen(chosen.slice(0, 1))}>Clear (keep first)</button>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((it) => {
          const pos = chosen.indexOf(it.id);
          const on = pos >= 0;
          const locked = (!on && full) || (on && chosen.length === 1);
          return (
            <li key={it.id}>
              <label className={`flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors ${on ? 'border-[#0a84ff]/40 bg-[#0a84ff]/5' : 'border-rule'} ${locked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
                <input type="checkbox" className="h-5 w-5 accent-[#0a84ff]" checked={on} disabled={locked} onChange={() => toggle(it.id)} />
                <span className="flex-1 font-medium">{it.title}</span>
                {on && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#0a84ff] px-1.5 text-xs font-bold text-white">{pos + 1}</span>}
              </label>
            </li>
          );
        })}
      </ul>
      {full && <p className="text-sm text-mute">That's {max}: untick one to choose another.</p>}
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

  const load = () => api('/site-settings').then((d) => { setData(d); setRoles(d.hiddenRoles); setServices(d.homeServices); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const changed = useMemo(() => data && (!same(roles, data.hiddenRoles) || services.join() !== data.homeServices.join()), [data, roles, services]);

  const confirm = async () => {
    setErr(''); setNote(''); setBusy(true);
    try {
      const r = await api('/site-settings', { method: 'PUT', body: { hiddenRoles: roles, homeServices: services }, toast: 'Website updated. Changes show within about a minute.' });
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
          <Pick items={data.services} chosen={services} setChosen={setServices} max={data.maxHomeServices || 10} />
          <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-rule bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
            <button className="btn" disabled={!changed || busy} onClick={confirm}>{busy ? 'Saving' : 'Confirm'}</button>
            <button className="btn-ghost" disabled={!changed || busy} onClick={() => { setRoles(data.hiddenRoles); setServices(data.homeServices); setNote(''); }}>Undo changes</button>
            <span className="text-sm text-mute">
              {changed ? 'You have unsaved changes.' : note || (data.updatedAt ? `Last saved ${fmt(data.updatedAt)}${data.updatedBy ? ` by ${data.updatedBy}` : ''}` : 'Showing the default choices.')}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
