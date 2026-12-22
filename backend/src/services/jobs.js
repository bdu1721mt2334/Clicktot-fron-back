// Job openings: card colour themes, the public shape, and the one-time copy of the starting jobs.
import { Job, JobImage } from '../models/index.js';
import { SEED_JOBS } from '../config/seedJobs.js';
import { CAREER_ROLES } from '../config/env.js';

// card colour sets (the 5 the site started with)
export const JOB_THEMES = {
  midnight: { label: 'Midnight blue', skyTop: '#0B1230', skyBottom: '#2E4A6E', holoTint: '#D8CBF3', holoMint: '#CFF1E3' },
  plum: { label: 'Plum', skyTop: '#24132E', skyBottom: '#6B386B', holoTint: '#F3CBE8', holoMint: '#E6D9F7' },
  amber: { label: 'Amber', skyTop: '#1E190C', skyBottom: '#7C5619', holoTint: '#F5DFB0', holoMint: '#F1EEC0' },
  teal: { label: 'Teal', skyTop: '#0C2420', skyBottom: '#1E6659', holoTint: '#BBEFE0', holoMint: '#CFF1E3' },
  ruby: { label: 'Ruby', skyTop: '#2A1215', skyBottom: '#7B2D38', holoTint: '#F5C6CE', holoMint: '#EFC6E9' },
};

/** the job as the website's career cards need it */
export function publicJob(j) {
  const t = JOB_THEMES[j.theme] || JOB_THEMES.midnight;
  return {
    slug: j.slug, title: j.title, cardName: j.cardName || j.title, cardType: j.cardType || j.department || '',
    department: j.department || '', location: j.location || '', type: j.type || '', experience: j.experience || '',
    rarity: j.rarity || 4, rarityLabel: j.rarityLabel || 'Open Role', image: j.image || '',
    frontBlurb: j.frontBlurb || '', keySkills: j.keySkills || [], shortSummary: j.shortSummary || '',
    responsibilities: j.responsibilities || [], eligibility: j.eligibility || [], perks: j.perks || [],
    edition: j.location || '', skyTop: t.skyTop, skyBottom: t.skyBottom, holoTint: t.holoTint, holoMint: t.holoMint,
  };
}

/** first start with no jobs saved: copy the starting 5 in, so they can be edited */
export async function seedJobs() {
  if (await Job.estimatedDocumentCount()) return;
  try {
    await Job.insertMany(SEED_JOBS.map((j) => ({ ...j, updatedBy: 'system' })), { ordered: false });
    console.log(`Jobs: added the ${SEED_JOBS.length} starting job openings`);
  } catch (e) {
    if (e.code !== 11000) console.error('Jobs: could not add the starting jobs', e.message);
  }
}

/** the job title for an application (saved jobs first, then the old fixed list) */
export async function jobTitleFor(slug) {
  const j = await Job.findOne({ slug: String(slug) }).select('title').lean();
  return j?.title || CAREER_ROLES[slug] || null;
}

/** picture checks: real JPEG / PNG / WebP by content, at most 2 MB */
export const MAX_JOB_IMAGE = 2 * 1024 * 1024;
export function imageType(buf) {
  if (!buf?.length) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}
export { JobImage };
