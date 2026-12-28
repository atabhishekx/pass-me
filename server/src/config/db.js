import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

export const connectDB = async () => {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  const conn = await mongoose.connect(env.mongodbUri, {
    ...(env.databaseName && { dbName: env.databaseName }),
    serverSelectionTimeoutMS: 10000,
    autoIndex: !env.isProduction,
  });

  console.log(
    `[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
  );

  return conn;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('[db] MongoDB connection closed.');
  }
};
