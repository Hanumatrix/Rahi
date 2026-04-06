/**
 * MongoDB Connection Helper
 * 
 * This module provides a singleton connection to MongoDB, optimized for
 * serverless environments like Vercel.
 * 
 * ACADEMIC EXPLANATION:
 * In serverless environments, each function invocation may create a new
 * database connection. This can quickly exhaust connection limits.
 * 
 * Solution: Cache the connection promise globally. If a connection already
 * exists, reuse it. This pattern is recommended by MongoDB for serverless.
 * 
 * Reference: https://www.mongodb.com/docs/drivers/node/current/fundamentals/connection/
 */

import mongoose from 'mongoose';

// TypeScript: Extend global to cache connection
declare global {
  // eslint-disable-next-line no-var
  var mongoose: any;
}

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error(
    'Please define the MONGODB_URI environment variable inside .env.local\n' +
    'Get your connection string from MongoDB Atlas: https://cloud.mongodb.com'
  );
}

/**
 * Global connection cache
 * In development, module-level caching works fine.
 * In production (serverless), we use global namespace.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

/**
 * Main function to get MongoDB connection
 * Uses connection pooling for efficiency
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  // Return cached connection if available
  if (cached!.conn) {
    return cached!.conn;
  }

  // If no promise exists, create a new connection
  if (!cached!.promise) {
    const opts = {
      bufferCommands: false, // Disable command buffering
      maxPoolSize: 10, // Maximum number of connections in pool
      serverSelectionTimeoutMS: 5000, // Timeout for server selection
      socketTimeoutMS: 45000, // Timeout for socket operations
    };

    cached!.promise = mongoose.connect(MONGODB_URI!, opts).then((mongoose) => {
      console.log('✅ MongoDB connected successfully');
      return mongoose;
    });
  }

  try {
    cached!.conn = await cached!.promise;
  } catch (e: any) {
    cached!.promise = null;
    
    if (e.code === 'ETIMEOUT' || e.syscall === 'querySrv') {
      console.error('❌ MongoDB connection failed: ETIMEOUT. Are you offline or is your network restricted?');
    } else {
      console.error('❌ MongoDB connection failed:', e);
    }
    
    throw e;
  }

  return cached!.conn;
}

/**
 * Disconnect from MongoDB
 * Useful for testing and graceful shutdown
 */
export async function disconnectFromDatabase(): Promise<void> {
  if (cached!.conn) {
    await mongoose.disconnect();
    cached!.conn = null;
    cached!.promise = null;
    console.log('🔌 MongoDB disconnected');
  }
}

/**
 * Check if database is connected
 */
export function isConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export default connectToDatabase;
