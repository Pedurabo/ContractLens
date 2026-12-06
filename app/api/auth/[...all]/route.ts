import { toNextJsHandler } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return toNextJsHandler(getAuth()).GET(request);
}

export async function POST(request: Request): Promise<Response> {
  const auth = getAuth();
  const handler = toNextJsHandler(auth);
  const isEmailSignIn = new URL(request.url).pathname.endsWith("/sign-in/email");

  // Capture only the already-validated session presented by this browser.
  // A successful sign-in replaces that browser's session identifier without
  // terminating sessions held by other devices that were not presented here.
  const previousSession = isEmailSignIn
    ? await auth.api.getSession({
        headers: request.headers,
        query: { disableCookieCache: true },
      })
    : null;

  const response = await handler.POST(request);

  if (isEmailSignIn && previousSession && response.ok) {
    const payload = await response.clone().json().catch(() => null) as
      | { token?: string; user?: { id?: string } }
      | null;

    if (payload?.token && payload.user?.id) {
      // The old identifier must stop authenticating before the replacement
      // cookie is returned to the browser. Other device sessions are untouched.
      await prisma.session.deleteMany({
        where: { id: previousSession.session.id },
      });
    }
  }

  return response;
}
