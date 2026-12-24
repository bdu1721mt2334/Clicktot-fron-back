// Enquiries from someone who already wrote 3 times that day. No email goes out until you allow it.
import { useEffect, useState } from 'react';
import { api } from './api';

const CHANGED = 'held:changed';
export const decide = async (id, allow) => {
  try { await api(`/held-enquiries/${id}`, { method: 'POST', body: { allow }, toast: allow ? 'Emails sent.' : 'Not sent.' }); }
  catch { /* the notification shows the reason */ }
  window.dispatchEvent(new Event(CHANGED));
};
/** The waiting list; looks again every 30 seconds while the page is open. */
export function useHeld(on = true) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (!on) return undefined;
    const load = () => api('/held-enquiries').then((d) => setItems(d.items || [])).catch(() => {});
    const tick = () => { if (!document.hidden) load(); };
    load();
    const t = setInterval(tick, 30000);
    window.addEventListener(CHANGED, load); document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); window.removeEventListener(CHANGED, load); document.removeEventListener('visibilitychange', tick); };
  }, [on]);
  return items;
}
