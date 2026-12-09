import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

let server: ChildProcess | undefined;
let exited = false;
let output = "";
let baseUrl = "";

function getFreePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (address && typeof address !== "string") {
        const { port } = address;
        probe.close(() => resolvePort(port));
      } else {
        probe.close(() =>
          reject(new Error("Não foi possível abrir uma porta.")),
        );
      }
    });
  });
}

async function waitForServer(): Promise<void> {
  const deadline = Date.now() + 30_000;

  while (Date.now() < deadline) {
    if (exited) break;
    try {
      const response = await fetch(baseUrl, {
        signal: AbortSignal.timeout(1_000),
      });
      if (response.ok) return;
    } catch {
      // O servidor ainda não está ouvindo nesta porta.
    }
    await delay(250);
  }

  throw new Error(`O servidor de produção não iniciou.\n${output}`);
}

async function stopServer(signal: NodeJS.Signals): Promise<void> {
  if (!server?.pid || exited) return;

  try {
    if (process.platform === "win32") {
      server.kill(signal);
    } else {
      process.kill(-server.pid, signal);
    }
  } catch {
    // O processo já terminou.
  }

  await Promise.race([
    new Promise<void>((resolveExit) => {
      if (exited) resolveExit();
      else server?.once("exit", () => resolveExit());
    }),
    delay(5_000),
  ]);
}

beforeAll(async () => {
  if (!existsSync(resolve(".next/BUILD_ID"))) {
    throw new Error("Execute npm run build antes dos testes de produção.");
  }

  const port = await getFreePort();
  baseUrl = `http://127.0.0.1:${port}`;

  server = spawn(
    process.execPath,
    [resolve("node_modules/next/dist/bin/next"), "start", "-p", String(port)],
    {
      cwd: process.cwd(),
      detached: process.platform !== "win32",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  server.once("exit", () => {
    exited = true;
  });
  server.stdout?.on("data", (chunk: Buffer) => {
    output += chunk.toString();
  });
  server.stderr?.on("data", (chunk: Buffer) => {
    output += chunk.toString();
  });

  await waitForServer();
}, 60_000);

afterAll(async () => {
  await stopServer("SIGTERM");
  await stopServer("SIGKILL");
}, 15_000);

describe("build de produção", () => {
  it("retorna 200 e mostra Em Construção na home", async () => {
    const response = await fetch(baseUrl);

    expect(response.status).toBe(200);
    expect(await response.text()).toContain("Em Construção");
  });

  it("retorna 404 para um endereço que não existe", async () => {
    const response = await fetch(`${baseUrl}/rota-que-nao-existe`);

    expect(response.status).toBe(404);
  });
});
