// Purpose: Send an enquiry to the ClickTots backend (POST /api/enquiries).
//   VITE_API_URL is optional: leave empty in dev (Vite proxies /api) or set to the API origin.
import { getTurnstileToken } from "@/lib/turnstile";
const API = import.meta.env.VITE_API_URL || "";

/** Resolves to "sent". Throws (with a readable message) if the server rejects the request. */
export async function sendLead(data, _to, source = "contact-page") {
  const turnstileToken = await getTurnstileToken();
  const res = await fetch(`${API}/api/enquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ ...data, source, ...(turnstileToken && { turnstileToken }) }),
  });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw Object.assign(new Error(j.error || `Request failed (${res.status})`), { code: j.code });
  }
  return "sent";
}
