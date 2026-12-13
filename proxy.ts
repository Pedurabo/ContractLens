import { clerkMiddleware } from "@clerk/nextjs/server";

const diagnosticsEnabled = () => process.env.W3_RUNTIME_DIAGNOSTICS === "1";

const clerkHandler = clerkMiddleware(
  (_auth, req) => {
    if (diagnosticsEnabled()) {
      console.info(`[W3 Clerk trace] callback.enter path=${req.nextUrl.pathname}`);
      console.info(`[W3 Clerk trace] callback.return path=${req.nextUrl.pathname}`);
    }
  },
  { debug: diagnosticsEnabled() },
);

export default async function proxy(...args: Parameters<typeof clerkHandler>) {
  const request = args[0];
  const path = request.nextUrl.pathname;
  const startedAt = performance.now();

  if (diagnosticsEnabled()) {
    console.info(`[W3 Clerk trace] proxy.enter path=${path}`);
  }

  try {
    const response = await clerkHandler(...args);

    if (diagnosticsEnabled()) {
      console.info(
        `[W3 Clerk trace] proxy.complete path=${path} elapsedMs=${Math.round(performance.now() - startedAt)} status=${response?.status ?? "none"}`,
      );
    }

    return response;
  } catch (error) {
    if (diagnosticsEnabled()) {
      const errorType = error instanceof Error ? error.name : typeof error;
      console.error(
        `[W3 Clerk trace] proxy.error path=${path} elapsedMs=${Math.round(performance.now() - startedAt)} errorType=${errorType}`,
      );
    }

    throw error;
  }
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
