import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

/**
 * Prefer Supabase pooler URL when set (published/cloud).
 * DATABASE_URL remains for local Postgres / Cursor host DB.
 * Falls back to in-process PGlite when neither is set.
 */
function resolveDatabaseUrl(): string {
  return (
    process.env.SUPABASE_DB_URL?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    ""
  );
}

function resolveUnpooledUrl(): string {
  return (
    process.env.SUPABASE_DB_URL_UNPOOLED?.trim() ||
    process.env.DATABASE_URL_UNPOOLED?.trim() ||
    resolveDatabaseUrl()
  );
}

const databaseUrl = resolveDatabaseUrl();
const looksLikeSupabase =
  /supabase\.(co|com)/i.test(databaseUrl) ||
  Boolean(process.env.SUPABASE_DB_URL?.trim());

const globalForDb = globalThis as typeof globalThis & {
  __umaykanPool?: pg.Pool;
  __umaykanLocal?: Promise<PGlite>;
};

export function isRemotePostgres(): boolean {
  return databaseUrl !== "";
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    globalForDb.__umaykanPool ??= new pg.Pool({
      connectionString: databaseUrl,
      // Serverless / multi-instance: keep client pool small; Supabase pooler does the rest.
      max: looksLikeSupabase ? 1 : 5,
      ssl: looksLikeSupabase ? { rejectUnauthorized: false } : undefined,
    });
    return (await globalForDb.__umaykanPool.query(text, params)).rows as T[];
  }
  globalForDb.__umaykanLocal ??= startLocal().catch((error: unknown) => {
    globalForDb.__umaykanLocal = undefined;
    throw error;
  });
  return (await (await globalForDb.__umaykanLocal).query<T>(text, params)).rows;
}

/** Direct / session connection for migrations (not the transaction pooler). */
export function migrationConnectionString(): string {
  return resolveUnpooledUrl();
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite();
  const files = (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    try {
      await db.exec(await readFile(`migrations/${file}`, "utf8"));
    } catch (error) {
      // Later additive migrations are also patched in ensureSchema(); don't
      // leave the whole local DB unusable if one historical file flakes.
      console.warn(`local migrate skipped ${file}:`, error);
    }
  }
  return db;
}
