import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startServer, type TestServer } from "./helpers/server";

let server: TestServer;
let client: Client;

beforeAll(async () => {
  server = await startServer();
  client = new Client({ connectionString: server.env.DATABASE_URL });
  await client.connect();
}, 60_000);

afterAll(async () => {
  await client?.end();
  await server?.stop();
}, 15_000);

describe("GET /api/v1/status", () => {
  it("retorna a data/hora atual e as métricas do banco de dados real", async () => {
    const response = await fetch(`${server.baseUrl}/api/v1/status`);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");

    const body = await response.json();

    expect(typeof body.updated_at).toBe("string");
    expect(new Date(body.updated_at).toISOString()).toBe(body.updated_at);
    expect(Math.abs(Date.now() - Date.parse(body.updated_at))).toBeLessThan(
      10_000,
    );

    // Consulta o banco de verdade para conferir os valores retornados pela rota.
    const { rows } = await client.query<{
      version: string;
      max_connections: number;
      open_connections: number;
    }>(`
      SELECT
        version() AS version,
        current_setting('max_connections')::int AS max_connections,
        (SELECT count(*)::int FROM pg_stat_activity) AS open_connections
    `);
    const actual = rows[0];

    expect(body.database.version).toBe(actual.version);
    expect(body.database.max_connections).toBe(actual.max_connections);
    expect(body.database.open_connections).toBeGreaterThan(0);
    expect(body.database.open_connections).toBeLessThanOrEqual(
      actual.max_connections,
    );
    // A própria conexão do teste e o pool da rota podem variar entre as consultas.
    expect(
      Math.abs(body.database.open_connections - actual.open_connections),
    ).toBeLessThanOrEqual(3);
  });
});
