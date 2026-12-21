// Side notifications (React-Toastify) for the admin panel.
// The "unstyled" build + the CSS file below keep it inside the admin page's security rules (no injected <style>).
import { toast } from 'react-toastify/unstyled';
import 'react-toastify/dist/ReactToastify.css';

export { toast };
export const ok = (msg) => toast.success(msg);
export const fail = (msg) => toast.error(msg || 'Something went wrong. Please try again.');
export const info = (msg) => toast.info(msg);
