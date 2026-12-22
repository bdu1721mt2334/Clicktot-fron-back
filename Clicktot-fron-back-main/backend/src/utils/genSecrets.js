import crypto from 'node:crypto';
const r = (n) => crypto.randomBytes(n).toString('hex');
console.log(`CSRF_SECRET=${r(32)}\nIP_HASH_SALT=${r(16)}\nFILE_ENCRYPTION_KEY=${r(32)}`);
