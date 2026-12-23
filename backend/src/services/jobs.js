// Job openings: card colour themes, the public shape, and the one-time copy of the job list.
import { Job, JobImage, SiteSettings } from '../models/index.js';
import { SEED_JOBS, SEED_VERSION, SEED_ADDED, SEED_REMOVED } from '../config/seedJobs.js';
import mongoose from 'mongoose';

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
    frontBlurb: j.frontBlurb || '', cardSkills: j.cardSkills || [], keySkills: j.keySkills || [], shortSummary: j.shortSummary || '',
    responsibilities: j.responsibilities || [], eligibility: j.eligibility || [], perks: j.perks || [],
    edition: j.location || '', skyTop: t.skyTop, skyBottom: t.skyBottom, holoTint: t.holoTint, holoMint: t.holoMint,
  };
}

/** Copy the job list in config/seedJobs.js into the database ONCE per SEED_VERSION. The listed jobs are created (or
 *  updated when the same web address exists) and every other job is hidden, not deleted, so its applications stay.
 *  After that the admin panel is the boss: edits, hidden and deleted jobs are never touched again by a restart. */
export async function seedJobs() {
  try {
    const site = await SiteSettings.findById('site').lean();
    if ((site?.jobsVersion || 0) >= SEED_VERSION) return;
    if (site?.jobsVersion >= 2) {
      // the list is already in (and maybe edited in admin): only add what is new and hide what was dropped
      for (const { slug, ...job } of SEED_JOBS.filter((j) => SEED_ADDED.includes(j.slug)))
        if (!(await Job.exists({ slug }))) await Job.create({ slug, ...job, updatedBy: 'system' });
      await Job.updateMany({ slug: mongoose.trusted({ $in: SEED_REMOVED }) }, { active: false });
    } else {
      for (const { slug, ...job } of SEED_JOBS)
        await Job.findOneAndUpdate({ slug }, { ...job, updatedBy: 'system' }, { upsert: true });
      await Job.updateMany({ slug: mongoose.trusted({ $nin: SEED_JOBS.map((j) => j.slug) }) }, { active: false });
    }
    await SiteSettings.findByIdAndUpdate('site', { jobsVersion: SEED_VERSION }, { upsert: true }); // last: if something failed above, the next start tries again
    console.log(`Jobs: list version ${SEED_VERSION} is in`);
  } catch (e) {
    console.error('Jobs: could not add the job openings', e.message);
  }
}

/** the job title for an application; null when the job is hidden, deleted or unknown (no more applications) */
export async function jobTitleFor(slug) {
  const j = await Job.findOne({ slug: String(slug), active: true }).select('title').lean();
  return j?.title || null;
}

const imageId = (path) => /^\/api\/jobs\/image\/([a-f0-9]{24})$/.exec(path || '')?.[1];
/** Free database space: remove `oldImage` if no job uses it any more, and pictures uploaded over a day ago but never used. */
export async function tidyJobImages(oldImage) {
  try {
    const used = (await Job.find().select('image').lean()).map((j) => imageId(j.image)).filter(Boolean);
    const old = imageId(oldImage);
    if (old && !used.includes(old)) await JobImage.findByIdAndDelete(old);
    await JobImage.deleteMany({ _id: mongoose.trusted({ $nin: used }), createdAt: mongoose.trusted({ $lt: new Date(Date.now() - 864e5) }) });
  } catch (e) { console.error('Jobs: picture clean-up failed', e.message); }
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
