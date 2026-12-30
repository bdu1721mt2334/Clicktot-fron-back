import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { createApp } from './app.js';
import { startMailWorker } from './services/mailQueue.js';
import { seedJobs } from './services/jobs.js';

// A missed error in the background is written to the log; it must not take the whole website API down.
process.on('unhandledRejection', (e) => console.error('[server] unhandled:', e?.message || e));

// The server answers first and the database joins right after: if the database is away for a moment, the website still opens.
const server = createApp().listen(env.PORT, () => console.log(`API listening on :${env.PORT}`));
const stop = () => {
  server.close(() => mongoose.disconnect().then(() => process.exit(0)));
  setTimeout(() => process.exit(0), 10000).unref(); // open connections never block a restart
};
process.on('SIGINT', stop); process.on('SIGTERM', stop);

for (;;) {
  try { await connectDb(); break; }
  catch (e) {
    console.error(`[db] NOT CONNECTED: ${String(e?.message || e).split('\n')[0].slice(0, 200)}`);
    console.error('[db] MongoDB Atlas: add the IP address of this computer or server under Network Access. Trying again in 15 seconds.');
    await new Promise((r) => setTimeout(r, 15000));
  }
}
await seedJobs();
startMailWorker();
