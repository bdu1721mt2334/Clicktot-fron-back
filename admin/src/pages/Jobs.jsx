import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { Btn, ErrorNote, Spinner, fmt } from '../components/ui.jsx';

// Job openings on the website's Career page: create, edit, switch on/off, delete.
// Each job becomes a card on the Career page and its own page (/career/<web address>) with the Apply form.

const EMPTY = {
  title: '', cardName: '', cardType: '', department: '', location: 'Chennai · Hybrid', type: 'Full-Time', experience: '1–3 Years',
  rarity: 4, rarityLabel: 'Open Role', theme: 'midnight', image: '', frontBlurb: '', cardSkills: [], keySkills: [], shortSummary: '',
  responsibilities: [], eligibility: [], perks: [], active: true, order: 100,
};
const TYPES = ['Full-Time', 'Part-Time', 'Internship', 'Contract', 'Freelance'];
const BADGES = ['Open Role', 'Urgent Hiring', 'New', 'Internship', 'Remote'];
const toLines = (a) => (a || []).join('\n');
const fromLines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);
const isUploaded = (src) => /^\/api\/jobs\/image\//.test(src || '');

function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-mute">{hint}</span>}
    </label>
  );
}

function Picture({ value, onChange }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { onChange(value, 'Picture must be smaller than 2 MB.'); return; }
    setBusy(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const r = await api('/jobs/image', { method: 'POST', body: fd, toast: 'Picture uploaded. Press Save to keep it.' });
      onChange(r.image);
    } catch { /* the error notification already explains it */ }
    setBusy(false);
    input.current.value = '';
  };
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="grid h-28 w-44 place-items-center overflow-hidden rounded-lg border border-rule bg-chalk text-center text-xs text-mute">
        {isUploaded(value) ? <img src={value} alt="" className="h-full w-full object-cover" />
          : value ? <span className="px-2">Built-in picture<br />({value.split('/').pop()})</span>
          : <span>No picture yet</span>}
      </div>
      <div className="space-y-2">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        <Btn type="button" className="btn-ghost" busy={busy} busyText="Uploading…" onClick={() => input.current.click()}>{value ? 'Change picture' : 'Upload picture'}</Btn>
        <p className="text-xs text-mute">JPG, PNG or WebP, up to 2 MB. A wide picture (about 1200 × 800) looks best.</p>
      </div>
    </div>
  );
}

function JobForm({ job, themes, onDone, onCancel }) {
  const [f, setF] = useState(() => ({ ...EMPTY, ...job }));
  const [t, setT] = useState(() => ({ cardSkills: toLines(job?.cardSkills), keySkills: toLines(job?.keySkills), responsibilities: toLines(job?.responsibilities), eligibility: toLines(job?.eligibility), perks: toLines(job?.perks) }));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }));
  const setTxt = (k) => (e) => setT((s) => ({ ...s, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    const body = {
      title: f.title.trim(), cardName: f.cardName.trim() || f.title.trim().slice(0, 40), cardType: f.cardType.trim(), department: f.department.trim(),
      location: f.location.trim(), type: f.type, experience: f.experience.trim(), rarity: Number(f.rarity), rarityLabel: f.rarityLabel.trim(),
      theme: f.theme, image: f.image || '', frontBlurb: f.frontBlurb.trim(), shortSummary: f.shortSummary.trim(),
      cardSkills: fromLines(t.cardSkills), keySkills: fromLines(t.keySkills),
      responsibilities: fromLines(t.responsibilities), eligibility: fromLines(t.eligibility), perks: fromLines(t.perks),
      active: !!f.active, order: Number(f.order) || 0,
    };
    if (!body.image) return setErr('Please upload a picture for the card.');
    if (!body.responsibilities.length) return setErr('Add at least one line under "What they will do".');
    setBusy(true);
    try {
      const saved = job?._id
        ? await api(`/jobs/${job._id}`, { method: 'PATCH', body, toast: 'Job saved. The Career page updates within about a minute.' })
        : await api('/jobs', { method: 'POST', body, toast: 'New job opening created. It shows on the Career page within about a minute.' });
      onDone(saved);
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };

  return (
    <form onSubmit={save} className="space-y-6 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">{job?._id ? `Edit: ${job.title}` : 'New job opening'}</h1>
        <button type="button" className="btn-ghost" onClick={onCancel}>← Back to jobs</button>
      </div>
      <ErrorNote e={err} />

      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">The card (front)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Job title *" hint="Full name of the role, e.g. Web Developer (MERN Stack)"><input className="input" required minLength={3} maxLength={90} value={f.title} onChange={set('title')} /></Field>
          <Field label="Short name on the card" hint="Fits on the card, e.g. Web Developer (leave empty to use the job title)"><input className="input" maxLength={40} value={f.cardName} onChange={set('cardName')} /></Field>
          <Field label="Team line" hint="e.g. Engineering · Full-Stack"><input className="input" maxLength={60} value={f.cardType} onChange={set('cardType')} /></Field>
          <Field label="Badge on the picture"><input className="input" list="job-badges" maxLength={30} value={f.rarityLabel} onChange={set('rarityLabel')} /><datalist id="job-badges">{BADGES.map((b) => <option key={b} value={b} />)}</datalist></Field>
          <Field label="Stars (1 to 5)"><select className="input" value={f.rarity} onChange={set('rarity')}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}</select></Field>
          <Field label="Card colours"><select className="input" value={f.theme} onChange={set('theme')}>{themes.map((th) => <option key={th.id} value={th.id}>{th.label}</option>)}</select></Field>
        </div>
        <div className="flex gap-2">{themes.filter((th) => th.id === f.theme).map((th) => [th.skyTop, th.skyBottom, th.holoTint, th.holoMint].map((c) => <span key={c} className="h-6 w-10 rounded" style={{ background: c }} />))}</div>
        <Field label="Picture"><Picture value={f.image} onChange={(v, e2) => (e2 ? setErr(e2) : set('image')(v))} /></Field>
        <Field label='"More about role" text' hint="One short sentence shown on the card front."><textarea className="input" rows={2} maxLength={160} value={f.frontBlurb} onChange={set('frontBlurb')} /></Field>
      </section>

      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">Card back and job page</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Department" hint="e.g. Web Development"><input className="input" maxLength={60} value={f.department} onChange={set('department')} /></Field>
          <Field label="Location" hint="e.g. Chennai · Hybrid"><input className="input" maxLength={60} value={f.location} onChange={set('location')} /></Field>
          <Field label="Job type"><select className="input" value={f.type} onChange={set('type')}>{TYPES.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Experience" hint="e.g. 1–3 Years or Fresher"><input className="input" maxLength={40} value={f.experience} onChange={set('experience')} /></Field>
        </div>
        <Field label="Short skills on the card (one per line)" hint="One or two words each, 4 look best. e.g. Figma, Tally, SEO"><textarea className="input" rows={4} value={t.cardSkills} onChange={setTxt('cardSkills')} /></Field>
        <Field label="Key skills on the job page (one per line)" hint="The full list, up to 8."><textarea className="input" rows={5} value={t.keySkills} onChange={setTxt('keySkills')} /></Field>
        <Field label="Job description" hint="Shown on the job page. The card back shows its first sentence."><textarea className="input" rows={3} maxLength={400} value={f.shortSummary} onChange={set('shortSummary')} /></Field>
        <Field label='What they will do (one per line) *' hint="Shown as “What Will You Do?”."><textarea className="input" rows={5} value={t.responsibilities} onChange={setTxt('responsibilities')} /></Field>
        <Field label="Eligibility & skills (one per line)"><textarea className="input" rows={4} value={t.eligibility} onChange={setTxt('eligibility')} /></Field>
        <Field label="Why choose Clicktots (one per line)" hint="Shown as “Why should you choose Clicktots?”."><textarea className="input" rows={3} value={t.perks} onChange={setTxt('perks')} /></Field>
      </section>

      <section className="card grid gap-4 sm:grid-cols-2">
        <label className="flex cursor-pointer items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-[#0a84ff]" checked={!!f.active} onChange={set('active')} /><span className="font-medium">Show on the website</span></label>
        <Field label="Position" hint="Smaller numbers come first (1 = first card)."><input type="number" min={0} max={999} className="input w-32" value={f.order} onChange={set('order')} /></Field>
      </section>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-rule bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
        <Btn busy={busy} busyText="Saving…">{job?._id ? 'Save changes' : 'Create job opening'}</Btn>
        <button type="button" className="btn-ghost" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function Jobs() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [edit, setEdit] = useState(null); // null = list, {} = new, job = editing
  const [del, setDel] = useState(null);
  const load = () => api('/jobs').then(setData).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const toggle = async (j) => {
    try {
      const { _id, slug, createdAt, updatedAt, updatedBy, applications, ...rest } = j;
      await api(`/jobs/${j._id}`, { method: 'PATCH', body: { ...rest, active: !j.active }, toast: j.active ? `${j.title} is hidden from the website.` : `${j.title} is showing on the website.` });
      await load();
    } catch { /* notified */ }
  };
  const remove = async () => {
    try { await api(`/jobs/${del._id}/delete`, { method: 'POST', toast: `${del.title} deleted.` }); setDel(null); load(); } catch { /* notified */ }
  };

  if (!data && !err) return <Spinner />;
  if (edit) return <JobForm job={edit._id ? edit : null} themes={data.themes} onCancel={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />;

  const shown = data?.jobs.filter((j) => j.active).length || 0;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Job openings</h1>
        <button className="btn" onClick={() => setEdit({})}>+ New job opening</button>
      </div>
      <p className="text-[15px] text-mute">Each job is a card on the Career page with its own Apply form. {data && `${shown} of ${data.jobs.length} showing on the website.`}</p>
      <ErrorNote e={err} />
      {data && (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.jobs.map((j) => (
            <li key={j._id} className="card flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{j.title}</h2>
                  <p className="text-sm text-mute">{[j.department, j.location, j.type, j.experience].filter(Boolean).join(' · ')}</p>
                </div>
                <span className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold ${j.active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{j.active ? 'Showing' : 'Hidden'}</span>
              </div>
              <p className="text-sm text-mute">Position {j.order} · {j.applications} application{j.applications === 1 ? '' : 's'} · updated {fmt(j.updatedAt)}</p>
              <div className="mt-auto flex flex-wrap gap-2">
                <button className="btn-ghost" onClick={() => setEdit(j)}>Edit</button>
                <Btn className="btn-ghost" busyText="Saving…" onClick={() => toggle(j)}>{j.active ? 'Hide from website' : 'Show on website'}</Btn>
                <button className="btn-ghost text-tred" onClick={() => setDel(j)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {del && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="card max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Delete “{del.title}”?</h2>
            <p className="text-[15px] text-mute">The card and its page are removed from the website. Applications already received stay in Applications. To keep it for later, use “Hide from website” instead.</p>
            <div className="flex gap-2"><Btn className="btn bg-tred hover:bg-tred/90" busyText="Deleting…" onClick={remove}>Delete</Btn><button className="btn-ghost" onClick={() => setDel(null)}>Cancel</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
