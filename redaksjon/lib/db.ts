import pg from "pg";
import type { PoolClient, QueryResultRow } from "pg";
let pool: pg.Pool | undefined;
export function configured() {
  return Boolean(
    process.env.DATABASE_URL &&
    process.env.NEON_AUTH_BASE_URL &&
    process.env.NEON_AUTH_COOKIE_SECRET,
  );
}
function database() {
  if (!process.env.DATABASE_URL)
    throw new Error("Databasen er ikkje kopla til enno.");
  pool ??= new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 2,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
    allowExitOnIdle: true,
  });
  return pool;
}
export async function withDb<T>(work: (db: PoolClient) => Promise<T>) {
  const db = await database().connect();
  try {
    await db.query("SET search_path TO redaksjon, public");
    return await work(db);
  } finally {
    db.release();
  }
}
export async function transaction<T>(work: (db: PoolClient) => Promise<T>) {
  return withDb(async (db) => {
    await db.query("BEGIN");
    try {
      const value = await work(db);
      await db.query("COMMIT");
      return value;
    } catch (e) {
      await db.query("ROLLBACK");
      throw e;
    }
  });
}
export async function rows<T extends QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<T[]> {
  return withDb(async (db) => (await db.query<T>(text, values)).rows);
}
