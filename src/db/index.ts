import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required');
}

// For use in server-side code only
const client = postgres(process.env.DATABASE_URL, {
  prepare: false, // Required for Supabase connection pooling
});

export const db = drizzle(client, { schema });

export type Database = typeof db;
