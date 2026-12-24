// Side notifications (React-Toastify) for the admin panel.
// The "unstyled" build + the CSS file below keep it inside the admin page's security rules (no injected <style>).
import { toast } from 'react-toastify/unstyled';
import 'react-toastify/dist/ReactToastify.css';

export { toast };
// phones show only the first few words ("Signed in. Welcome back!" -> "Signed in"); errors always keep their full reason
const short = (msg) => (window.matchMedia('(max-width: 480px)').matches ? String(msg).split(/[.!?](?:\s|$)/)[0] : msg);
export const ok = (msg) => toast.success(short(msg));
export const fail = (msg) => toast.error(msg || 'Something went wrong. Please try again.');
export const info = (msg) => toast.info(short(msg));
