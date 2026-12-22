import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { createApp } from './app.js';
import { startMailWorker } from './services/mailQueue.js';
import { seedJobs } from './services/jobs.js';

await connectDb();
await seedJobs();
startMailWorker();
const server = createApp().listen(env.PORT, () => console.log(`API listening on :${env.PORT}`));
const stop = () => server.close(() => mongoose.disconnect().then(() => process.exit(0)));
process.on('SIGINT', stop); process.on('SIGTERM', stop);
