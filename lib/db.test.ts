import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ENV_KEYS = [
  "DATABASE_URL",
  "POSTGRES_USER",
  "POSTGRES_PASSWORD",
  "POSTGRES_DB",
  "POSTGRES_HOST",
  "POSTGRES_PORT",
];

type DbGlobal = typeof globalThis & { __tabnewsDbPool?: unknown };

function resetPool() {
  delete (globalThis as DbGlobal).__tabnewsDbPool;
}

async function getPoolOptions() {
  const { getPool } = await import("./db");
  const { options } = getPool();
  return { connectionString: options.connectionString, ssl: options.ssl };
}

describe("getPool", () => {
  beforeEach(() => {
    for (const key of ENV_KEYS) vi.stubEnv(key, undefined);
    resetPool();
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetPool();
  });

  it("prefere DATABASE_URL e habilita SSL para o Neon", async () => {
    const neonUrl =
      "postgresql://neon:segredo@ep-neon.neon.tech/neondb?sslmode=require";
    vi.stubEnv("DATABASE_URL", neonUrl);
    vi.stubEnv("POSTGRES_USER", "tabnews");
    vi.stubEnv("POSTGRES_PASSWORD", "local");
    vi.stubEnv("POSTGRES_DB", "local");

    expect(await getPoolOptions()).toEqual({
      connectionString: neonUrl,
      ssl: { rejectUnauthorized: false },
    });
  });

  it("usa credenciais separadas quando DATABASE_URL não existe", async () => {
    vi.stubEnv("POSTGRES_USER", "tabnews");
    vi.stubEnv("POSTGRES_PASSWORD", "senha com @");
    vi.stubEnv("POSTGRES_DB", "tabnews");
    vi.stubEnv("POSTGRES_HOST", "localhost");
    vi.stubEnv("POSTGRES_PORT", "5432");

    expect(await getPoolOptions()).toEqual({
      connectionString:
        "postgresql://tabnews:senha%20com%20%40@localhost:5432/tabnews",
      ssl: undefined,
    });
  });

  it("não habilita SSL para o Postgres local", async () => {
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql://tabnews:senha@localhost:5432/tabnews",
    );

    expect(await getPoolOptions()).toEqual({
      connectionString: "postgresql://tabnews:senha@localhost:5432/tabnews",
      ssl: undefined,
    });
  });

  it("habilita SSL para hosts remotos mesmo sem sslmode na URL", async () => {
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql://neon:segredo@ep-neon.neon.tech/neondb",
    );

    expect(await getPoolOptions()).toEqual({
      connectionString: "postgresql://neon:segredo@ep-neon.neon.tech/neondb",
      ssl: { rejectUnauthorized: false },
    });
  });

  it("falha quando não há DATABASE_URL nem credenciais separadas", async () => {
    const { getPool } = await import("./db");

    expect(() => getPool()).toThrow(/Configure DATABASE_URL ou POSTGRES_USER/);
  });
});
