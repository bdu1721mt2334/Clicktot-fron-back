import { decide, useHeld } from '../held.js';
import { Btn, fmt, nth } from './ui.jsx';

/** Box above the enquiry list: who tried more than 3 times in a day, with Send / Don't send. */
export default function Held({ onChange }) {
  const items = useHeld();
  if (!items.length) return null;
  const act = async (id, allow) => { await decide(id, allow); onChange?.(); };
  return (
    <section className="card border-tamber/60 !bg-[#fffaf0]" aria-label="Waiting for your permission">
      <h2 className="h-section">Waiting for your permission ({items.length})</h2>
      <p className="mt-1 text-sm text-mute">These people already sent 3 messages that day. No email goes out until you press Send.</p>
      <ul className="mt-3 divide-y divide-rule">
        {items.map((h) => (
          <li key={h._id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5">
            <div className="min-w-0 flex-1 basis-64">
              <p className="font-semibold">{h.name} <span className="ml-1 inline-block rounded-md bg-tamber/20 px-2 py-0.5 text-[13px] font-semibold text-[#8a5a00]">{nth(h.tryNo)} try</span></p>
              <p className="break-words text-sm text-mute">{[h.phone, h.email, h.service, fmt(h.createdAt)].filter(Boolean).join(' · ')}</p>
              {h.message && <p className="mt-1 line-clamp-2 break-words text-[15px]">{h.message}</p>}
            </div>
            <div className="flex gap-2">
              <Btn busyText="Sending…" onClick={() => act(h._id, true)}>Send</Btn>
              <Btn className="btn-ghost" busyText="Saving…" onClick={() => act(h._id, false)}>Don’t send</Btn>
            </div>
          </li>))}
      </ul>
    </section>
  );
}
