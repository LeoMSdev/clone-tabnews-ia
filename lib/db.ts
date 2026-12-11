import { Pool } from "pg";

type DbGlobal = typeof globalThis & { __tabnewsDbPool?: Pool };

export function getPool(): Pool {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL não está configurada.");
  }

  const globalForDb = globalThis as DbGlobal;

  // Reaproveita o pool entre hot reloads e módulos da aplicação.
  if (!globalForDb.__tabnewsDbPool) {
    globalForDb.__tabnewsDbPool = new Pool({
      connectionString: databaseUrl,
      max: 5,
    });
  }

  return globalForDb.__tabnewsDbPool;
}
