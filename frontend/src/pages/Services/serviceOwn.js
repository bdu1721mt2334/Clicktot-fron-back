// Purpose: Add the text of a category / service (content/<category>.js) to its page data.
import { CONTENT } from "./serviceContent";

const texts = new Map(); // category → its text, once downloaded
const loading = new Map();
const pages = new Map();

export const hasText = (detail) => texts.has(detail.hubCategory.slug);
export function loadText(detail) {
  const cat = detail.hubCategory.slug;
  if (!loading.has(cat)) {
    loading.set(
      cat,
      CONTENT[cat]().then(
        (m) => void texts.set(cat, m.default),
        (e) => {
          loading.delete(cat); // lost connection: ask again next time
          throw e;
        }
      )
    );
  }
  return loading.get(cat);
}

export function withOwnContent(detail) {
  if (pages.has(detail.slug)) return pages.get(detail.slug);
  const shared = texts.get(detail.hubCategory.slug);
  const own = detail.isCategory ? shared.category : shared.services[detail.slug];
  const { tools, avoid, stages, faqs } = shared; // the same on every page of the category
  const out = {
    ...detail,
    tools,
    avoid,
    stages,
    faqs,
    ...own,
    headline: own.headline,
    deliverables: detail.isCategory ? undefined : own.phases.map((p) => p.gives), // "What you get"
    flow: own.phases.map((p) => ({ title: p.title, gives: p.gives })),
  };
  pages.set(detail.slug, out);
  return out;
}
