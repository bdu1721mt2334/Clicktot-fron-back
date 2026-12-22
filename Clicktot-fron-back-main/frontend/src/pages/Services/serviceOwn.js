// Purpose: Add a service's own text (serviceContent.js) to its page data.
//   Kept apart from serviceRoutes.js so all that text downloads only when a service page opens,
//   not with the home page.
import { SERVICE_CONTENT } from "./serviceContent";

const cache = new Map();
export function withOwnContent(detail) {
  if (!detail) return detail;
  const own = SERVICE_CONTENT[detail.slug];
  if (!own) return detail;
  if (cache.has(detail.slug)) return cache.get(detail.slug);
  const { phases, ...text } = own;
  const out = { ...detail, ...text, own: true };
  if (phases) {
    out.phases = phases;
    out.flow = phases.map((p) => ({
      title: p.title,
      text: (p.text || p.how.join(". ")).replace(/\*\*/g, ""),
      gives: p.gives,
      result: p.result,
    }));
  }
  cache.set(detail.slug, out);
  return out;
}
