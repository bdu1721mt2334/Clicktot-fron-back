import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { Btn, ErrorNote, Spinner, fmt } from '../components/ui.jsx';

// Website controls: tick what shows on the live website, untick what should disappear, then Confirm.
// The website reads this within about a minute (visitors who already have the page open see it on their next visit).
// Choose which services (up to `max`) appear in the home page service orbit.
function Pick({ items, chosen, setChosen, max }) {
  const full = chosen.length >= max;
  const [find, setFind] = useState('');
  const q = find.trim().toLowerCase();
  const shown = items.filter((it) => !q || `${it.title} ${it.group}`.toLowerCase().includes(q));
  const groups = [...new Set(shown.map((it) => it.group || ''))];
  const toggle = (id) => setChosen(chosen.includes(id) ? chosen.filter((x) => x !== id) : full ? chosen : [...chosen, id]);
  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Home page services</h2>
        <span className={`text-sm font-semibold ${full ? 'text-ok' : 'text-mute'}`}>{chosen.length} of {max} chosen</span>
      </div>
      <p className="text-[15px] text-mute">Pick up to {max} of your services for the home page service orbit (The Autonomous Growth Stack). Each card opens that service's page. They show in the order you tick them.</p>
      <div className="flex flex-wrap gap-2">
        <input type="search" className="input max-w-sm" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a service" aria-label="Find a service" />
        <button type="button" className="btn-ghost" disabled={!chosen.length} onClick={() => setChosen(chosen.slice(0, 1))}>Clear (keep first)</button>
      </div>
      {!shown.length && <p className="text-[15px] text-mute">No service with that name.</p>}
      {groups.map((g) => (
      <div key={g} className="space-y-2">
      {g && <h3 className="pt-2 text-[15px] font-semibold">{g}</h3>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {shown.filter((it) => (it.group || '') === g).map((it) => {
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
      </div>
      ))}
      {full && <p className="text-sm text-mute">That's {max}: untick one to choose another.</p>}
    </section>
  );
}

export default function Website() {
  const [data, setData] = useState(null);
  const [services, setServices] = useState([]);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api('/site-settings').then((d) => { setData(d); setServices(d.homeServices); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const changed = useMemo(() => data && (services.join() !== data.homeServices.join()), [data, services]);

  const confirm = async () => {
    setErr(''); setNote(''); setBusy(true);
    try {
      const r = await api('/site-settings', { method: 'PUT', body: { homeServices: services }, toast: 'Website updated. Changes show within about a minute.' });
      setData({ ...data, ...r });
      setNote('Saved. The website shows these changes within about a minute.');
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  if (!data && !err) return <Spinner />;
  return (
    <div className="space-y-6 pb-24">
      <h1 className="page-title">Website</h1>
      <p className="text-[15px] text-mute">Choose the services for the home page. Nothing changes on the website until you press <b>Confirm</b>.</p>
      <ErrorNote e={err} />
      {data && (
        <>
          <p className="card text-[15px] text-mute">Career cards are now managed on the <b>Job openings</b> page (create, edit, show or hide jobs).</p>
          <Pick items={data.services} chosen={services} setChosen={setServices} max={data.maxHomeServices || 10} />
          <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-rule bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
            <Btn disabled={!changed} busy={busy} busyText="Saving…" onClick={confirm}>Confirm</Btn>
            <button className="btn-ghost" disabled={!changed || busy} onClick={() => { setServices(data.homeServices); setNote(''); }}>Undo changes</button>
            <span className="text-sm text-mute">
              {changed ? 'You have unsaved changes.' : note || (data.updatedAt ? `Last saved ${fmt(data.updatedAt)}${data.updatedBy ? ` by ${data.updatedBy}` : ''}` : 'Showing the default choices.')}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
