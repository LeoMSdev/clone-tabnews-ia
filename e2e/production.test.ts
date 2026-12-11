import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startServer, type TestServer } from "./helpers/server";

let server: TestServer;

beforeAll(async () => {
  server = await startServer();
}, 60_000);

afterAll(async () => {
  await server?.stop();
}, 15_000);

describe("build de produção", () => {
  it("retorna 200 e mostra Em Construção na home", async () => {
    const response = await fetch(server.baseUrl);

    expect(response.status).toBe(200);
    expect(await response.text()).toContain("Em Construção");
  });

  it("retorna 404 para um endereço que não existe", async () => {
    const response = await fetch(`${server.baseUrl}/rota-que-nao-existe`);

    expect(response.status).toBe(404);
  });
});
