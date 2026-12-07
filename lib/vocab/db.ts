import { SCHEMA } from "./schema";

export type Db = {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
};

export class MissingDatabaseError extends Error {
  constructor() {
    super("DATABASE_URL is not set");
    this.name = "MissingDatabaseError";
  }
}

export async function createSchema(db: Db): Promise<void> {
  for (const statement of SCHEMA) await db.query(statement);
}

/**
 * A DATABASE_URL starting with "pglite:" runs Postgres inside the app process,
 * for local testing. Anything else is a Neon connection string.
 */
export async function connect(url: string): Promise<Db> {
  let db: Db;
  if (url.startsWith("pglite:")) {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite(url.slice("pglite:".length));
    db = {
      query: async <T>(text: string, params?: unknown[]) => (await pg.query<T>(text, params)).rows,
    };
  } else {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(url);
    db = {
      query: async <T>(text: string, params?: unknown[]) => (await sql.query(text, params)) as T[],
    };
  }
  await createSchema(db);
  return db;
}

// Kept on globalThis so reloads in development reuse one connection.
const store = globalThis as typeof globalThis & { vocabDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (!url) return Promise.reject(new MissingDatabaseError());
  store.vocabDb ??= connect(url).catch((error) => {
    store.vocabDb = undefined;
    throw error;
  });
  return store.vocabDb;
}
