import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('sanitizeFilter', true); // blocks $-operators smuggled into query values
mongoose.set('strictQuery', true);

export async function connectDb() {
  // Unique indexes stop double jobs, double users and double applications, so they are always created (AUTO_INDEX=false turns it off).
  mongoose.set('autoIndex', process.env.AUTO_INDEX !== 'false');
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  for (const m of Object.values(mongoose.models)) m.on('index', (e) => e && console.error(`[db] index on ${m.modelName}:`, e.message));
  console.log('MongoDB connected');
}
export const gridBucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'resumes' });
