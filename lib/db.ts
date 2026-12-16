import { Pool, type PoolConfig } from "pg";

type DbGlobal = typeof globalThis & { __tabnewsDbPool?: Pool };

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1", "[::1]"];

function getConnectionString(): string {
  const databaseUrl = process.env.DATABASE_URL;

  // No Preview da Vercel, a DATABASE_URL do Neon tem prioridade sobre as
  // credenciais separadas usadas pelo Postgres local.
  if (databaseUrl) return databaseUrl;

  const {
    POSTGRES_USER: user,
    POSTGRES_PASSWORD: password,
    POSTGRES_DB: database,
    POSTGRES_HOST: host = "localhost",
    POSTGRES_PORT: port = "5432",
  } = process.env;

  if (!user || !password || !database) {
    throw new Error(
      "Configure DATABASE_URL ou POSTGRES_USER, POSTGRES_PASSWORD e POSTGRES_DB.",
    );
  }

  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${encodeURIComponent(database)}`;
}

function needsSsl(connectionString: string): boolean {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    return false;
  }

  const sslMode = url.searchParams.get("sslmode");
  if (sslMode) return sslMode !== "disable";

  // Bancos gerenciados (como o Neon) exigem TLS; o Postgres local do Docker não.
  return !LOCAL_HOSTS.includes(url.hostname);
}

export function getPool(): Pool {
  const connectionString = getConnectionString();
  const globalForDb = globalThis as DbGlobal;

  // Reaproveita o pool entre hot reloads e módulos da aplicação.
  if (!globalForDb.__tabnewsDbPool) {
    const config: PoolConfig = { connectionString, max: 5 };
    if (needsSsl(connectionString)) {
      config.ssl = { rejectUnauthorized: false };
    }
    globalForDb.__tabnewsDbPool = new Pool(config);
  }

  return globalForDb.__tabnewsDbPool;
}
