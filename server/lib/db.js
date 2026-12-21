import pg from 'pg';
import { readFile } from 'node:fs/promises';

// Return NUMERIC columns as JS numbers instead of strings.
pg.types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));
// Return DATE columns as plain 'YYYY-MM-DD' strings (no timezone shifting).
pg.types.setTypeParser(1082, (v) => v);

let pool;

// The pool is created on first use, so DATABASE_URL can be set by tests before connecting.
export function getPool() {
  if (!pool) {
    pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL || 'postgres://postgres@localhost:5433/pesaplan',
      ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
      max: 5,
    });
  }
  return pool;
}

export const query = (text, params) => getPool().query(text, params);

export async function migrate() {
  const sql = await readFile(new URL('../schema.sql', import.meta.url), 'utf8');
  await getPool().query(sql);
}
