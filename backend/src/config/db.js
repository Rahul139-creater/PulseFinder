import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  if (!env.mongodbUri) {
    throw new Error(
      'MONGODB_URI is not set. Please add your MongoDB Atlas or local URI to PulseFinder/.env'
    );
  }
  await mongoose.connect(env.mongodbUri);
  return mongoose.connection;
}
