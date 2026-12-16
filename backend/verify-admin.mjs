import { firebaseAuth } from './src/config/firebase.js';

const a = firebaseAuth();
const u = await a.getUserByEmail(process.argv[2]);
await a.updateUser(u.uid, { emailVerified: true });
console.log('Verified:', u.email);