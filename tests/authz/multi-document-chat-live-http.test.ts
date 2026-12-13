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

function summarizeRedirect(location: string | null, origin: string): string {
  if (!location) return "none";
  try {
    const target = new URL(location, origin);
    // Keep diagnostics useful without leaking query strings, fragments, or tokens.
    return `${target.origin}${target.pathname}`;
  } catch {
    return "present (destination redacted)";
  }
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
  let lastControlError = "No control request attempted.";
  try {
    // Wait for the server to accept connections before testing either route.
    // /favicon.ico bypasses the Clerk proxy matcher and may legitimately return 404.
    let controlResponse: Response | undefined;
    const startupDeadline = Date.now() + 30_000;
    while (Date.now() < startupDeadline) {
      if (child.exitCode !== null) {
        throw new Error("Next.js server exited before becoming ready:\\n" + output);
      }
      try {
        controlResponse = await fetch(`${origin}/favicon.ico`, {
          signal: AbortSignal.timeout(2_000),
        });
        break;
      } catch (error) {
        lastControlError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }
    assert.ok(
      controlResponse,
      `Next.js did not become reachable on its reserved port within 30 seconds. Last control-request error: ${lastControlError}\\n${output}`,
    );

    // /sign-in is matched by the Clerk proxy but does not enter the API handler.
    // Its response distinguishes proxy/middleware hangs from API-handler hangs.
    let matchedPageOutcome = "No matched-page request attempted.";
    try {
      const matchedPage = await fetch(`${origin}/sign-in`, {
        redirect: "manual",
        signal: AbortSignal.timeout(5_000),
      });
      const pageLocation = matchedPage.headers.get("location");
      matchedPageOutcome = `HTTP ${matchedPage.status}; redirect=${summarizeRedirect(pageLocation, origin)}`;
      await matchedPage.body?.cancel();
    } catch (error) {
      matchedPageOutcome = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    }
    console.log(`W3 runtime diagnostic: static control=HTTP ${controlResponse.status}; Clerk-matched /sign-in=${matchedPageOutcome}`);

    if (child.exitCode !== null) {
      throw new Error("Next.js server exited before the API request:\\n" + output);
    }

    let response: Response | undefined;
    let apiRequestError = "none";
    try {
      response = await fetch(`${origin}/api/chat/multi`, {
        method: "POST",
        redirect: "manual",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentIds: [], question: "runtime gate check" }),
        signal: AbortSignal.timeout(8_000),
      });
    } catch (error) {
      apiRequestError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    }

    if (response) {
      console.log(
        `W3 API diagnostic: HTTP ${response.status}; redirect=${summarizeRedirect(response.headers.get("location"), origin)}`
      );
    } else {
      console.log(`W3 API diagnostic: no response; requestError=${apiRequestError}`);
    }

    assert.ok(
      response,
      `Next.js did not return an API response within the bounded 8-second request. Error: ${apiRequestError}; Clerk-matched /sign-in outcome: ${matchedPageOutcome}\\n${output}`,
    );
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
