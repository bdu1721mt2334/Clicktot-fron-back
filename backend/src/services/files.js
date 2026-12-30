import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { env } from '../config/env.js';
import { gridBucket } from '../config/db.js';

export const MAX_RESUME_BYTES = 10 * 1024 * 1024;
const TYPES = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

/** Validate extension + magic bytes (never trust the client's MIME type). Returns {ext, mime} or throws. */
export function validateResume(buf, originalName = '') {
  const ext = (originalName.split('.').pop() || '').toLowerCase();
  if (!TYPES[ext]) throw new Error('Resume must be a PDF, DOC or DOCX file.');
  if (!buf?.length || buf.length > MAX_RESUME_BYTES) throw new Error('Resume must be smaller than 10 MB.');
  const head = buf.subarray(0, 8);
  if (ext === 'pdf') {
    if (head.subarray(0, 5).toString('latin1') !== '%PDF-') throw new Error('File content is not a valid PDF.');
    const raw = buf.toString('latin1');
    // /OpenAction alone is harmless (many normal PDFs have it); scripts, launch actions and attachments are still blocked.
    if (/\/(JavaScript|JS|Launch|EmbeddedFile)\b/.test(raw)) throw new Error('This PDF has embedded scripts or attachments, so we cannot accept it. Please open it, choose Print, then Save as PDF, and upload the new file.');
  } else if (ext === 'doc') {
    if (head.toString('hex') !== 'd0cf11e0a1b11ae1') throw new Error('File content is not a valid DOC.');
  } else {
    if (head.subarray(0, 4).toString('hex') !== '504b0304') throw new Error('File content is not a valid DOCX.');
    const raw = buf.toString('latin1');
    if (!raw.includes('word/') || !raw.includes('[Content_Types].xml')) throw new Error('File content is not a valid DOCX.');
    if (raw.includes('vbaProject.bin')) throw new Error('Macro-enabled documents are not accepted.');
  }
  return { ext, mime: TYPES[ext] };
}

export const safeFileName = (name) =>
  (name.split(/[\\/]/).pop() || 'resume').replace(/[^\w.\- ]+/g, '_').replace(/\.{2,}/g, '.').slice(0, 100);

// AES-256-GCM at rest, stored in GridFS (private; only reachable through authenticated API).
const key = () => Buffer.from(env.FILE_ENCRYPTION_KEY, 'hex');
export async function storeEncrypted(buf, filename) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(buf), c.final()]);
  const tag = c.getAuthTag();
  const id = await new Promise((resolve, reject) => {
    const up = gridBucket().openUploadStream(crypto.randomUUID(), { metadata: { original: filename } });
    up.on('error', reject).on('finish', () => resolve(up.id));
    Readable.from(enc).pipe(up);
  });
  return { fileId: id, iv: iv.toString('hex'), tag: tag.toString('hex'), sha256: crypto.createHash('sha256').update(buf).digest('hex') };
}
export async function readDecrypted(fileId, ivHex, tagHex) {
  const chunks = [];
  for await (const c of gridBucket().openDownloadStream(fileId)) chunks.push(c);
  const d = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(ivHex, 'hex'));
  d.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([d.update(Buffer.concat(chunks)), d.final()]);
}
export const deleteStored = (id) => gridBucket().delete(id).catch(() => {});