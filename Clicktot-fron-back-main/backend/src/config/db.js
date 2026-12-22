import mongoose from 'mongoose';
import { env, isProd } from './env.js';

mongoose.set('sanitizeFilter', true); // blocks $-operators smuggled into query values
mongoose.set('strictQuery', true);

export async function connectDb() {
  mongoose.set('autoIndex', !isProd ? true : process.env.AUTO_INDEX === 'true');
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  // In production run `npm run` once with AUTO_INDEX=true (or syncIndexes) so unique indexes exist.
  console.log('MongoDB connected');
}
export const gridBucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'resumes' });
