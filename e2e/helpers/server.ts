import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

export interface TestServer {
  baseUrl: string;
  env: Record<string, string>;
  stop: () => Promise<void>;
}

/** Lê as credenciais de desenvolvimento para o servidor e para os testes. */
export function loadDevelopmentEnv(): Record<string, string> {
  const filePath = resolve(".env.development");

  if (!existsSync(filePath)) {
    throw new Error(
      "Arquivo .env.development não encontrado. Configure o banco local antes dos testes E2E.",
    );
  }

  const env: Record<string, string> = {};

  for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const separator = line.indexOf("=");
    if (separator === -1) continue;

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    env[key] = value;
  }

  return env;
}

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

async function waitForServer(
  baseUrl: string,
  output: () => string,
  exited: () => boolean,
) {
  const deadline = Date.now() + 30_000;

  while (Date.now() < deadline) {
    if (exited()) break;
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

  throw new Error(`O servidor de produção não iniciou.\n${output()}`);
}

async function stopProcess(
  server: ChildProcess,
  exited: () => boolean,
  signal: NodeJS.Signals,
): Promise<void> {
  if (!server.pid || exited()) return;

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
      if (exited()) resolveExit();
      else server.once("exit", () => resolveExit());
    }),
    delay(5_000),
  ]);
}

/** Sobe o servidor de produção com as credenciais reais do banco local. */
export async function startServer(): Promise<TestServer> {
  if (!existsSync(resolve(".next/BUILD_ID"))) {
    throw new Error("Execute npm run build antes dos testes de produção.");
  }

  const env = loadDevelopmentEnv();
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;

  let exited = false;
  let output = "";

  const server = spawn(
    process.execPath,
    [resolve("node_modules/next/dist/bin/next"), "start", "-p", String(port)],
    {
      cwd: process.cwd(),
      detached: process.platform !== "win32",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, ...env, NODE_ENV: "production" },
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

  await waitForServer(
    baseUrl,
    () => output,
    () => exited,
  );

  return {
    baseUrl,
    env,
    stop: async () => {
      await stopProcess(server, () => exited, "SIGTERM");
      await stopProcess(server, () => exited, "SIGKILL");
    },
  };
}
