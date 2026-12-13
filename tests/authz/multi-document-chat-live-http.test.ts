import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";

async function reservePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const port = address.port;
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

test("live Next.js POST /api/chat/multi enforces unauthenticated no-store response", async () => {
  const port = await reservePort();
  const child = spawn(process.execPath, [
    "./node_modules/next/dist/bin/next",
    "start",
    "--hostname", "127.0.0.1",
    "--port", String(port),
  ], {
    cwd: process.cwd(),
    env: { ...process.env, NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let output = "";
  child.stdout.setEncoding("utf8").on("data", (chunk) => { output += chunk; });
  child.stderr.setEncoding("utf8").on("data", (chunk) => { output += chunk; });

  const origin = `http://127.0.0.1:${port}`;
  let bypassResponse: Response | undefined;
  try {
    bypassResponse = await fetch(`${origin}/favicon.ico`, {
      signal: AbortSignal.timeout(5_000),
    });
  } catch (error) {
    const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    assert.fail(`Next.js did not answer a static-path control request that bypasses Clerk middleware: ${detail}\\n${output}`);
  }
  assert.ok(bypassResponse, `Static-path control request returned no response.\\n${output}`);

  const url = `${origin}/api/chat/multi`;
  let response: Response | undefined;
  let lastRequestError = "No request attempt completed.";
  const deadline = Date.now() + 45_000;
  try {
    while (Date.now() < deadline) {
      if (child.exitCode !== null) throw new Error("Next.js server exited before becoming ready:\\n" + output);
      try {
        response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documentIds: [], question: "runtime gate check" }),
          signal: AbortSignal.timeout(3_000),
        });
        break;
      } catch (error) {
        lastRequestError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }

    assert.ok(response, `Next.js server did not return an HTTP response within 45 seconds. Last request error: ${lastRequestError}\\n${output}`);
    assert.equal(response.status, 401, "Unauthenticated live route must stop before resource access.\\n" + output);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const body = await response.json() as { error?: string };
    assert.equal(body.error, "Authentication required.");
  } finally {
    if (child.exitCode === null) {
      child.kill();
      await Promise.race([
        new Promise<void>((resolve) => child.once("exit", () => resolve())),
        new Promise<void>((resolve) => setTimeout(resolve, 5_000)),
      ]);
    }
  }
});
