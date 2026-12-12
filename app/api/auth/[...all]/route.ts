import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth/server";
import { isSessionWithinPolicy } from "@/lib/auth/session-policy";
import { challenge as mfaChallenge, confirm as mfaConfirm, disable as mfaDisable, enroll as mfaEnroll, verify as mfaVerify } from "@/lib/auth/mfa-routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const auth = await getAuth();
  const pathname = new URL(request.url).pathname;

  // Keep the browser-facing session state consistent with the same absolute
  // lifetime enforced by protected API routes. Do not expose an expired
  // application session through Better Auth's session-introspection endpoint.
  if (pathname.endsWith("/get-session")) {
    const sessionResult = await auth.api.getSession({
      headers: request.headers,
      query: { disableCookieCache: true },
    });

    if (sessionResult && !isSessionWithinPolicy(sessionResult.session)) {
      return Response.json(null, {
        headers: { "Cache-Control": "no-store" },
      });
    }
  }

  return toNextJsHandler(auth).GET(request);
}

export async function POST(request: Request): Promise<Response> {
  const mfaPath = new URL(request.url).pathname;
  if (mfaPath === "/api/auth/mfa/enroll") return mfaEnroll(request);
  if (mfaPath === "/api/auth/mfa/confirm") return mfaConfirm(request);
  if (mfaPath === "/api/auth/mfa/challenge") return mfaChallenge(request);
  if (mfaPath === "/api/auth/mfa/verify") return mfaVerify(request);
  if (mfaPath === "/api/auth/mfa/disable") return mfaDisable(request);

  const auth = await getAuth();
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
      const { prisma } = await import("@/lib/prisma");
      await prisma.session.deleteMany({
        where: { id: previousSession.session.id },
      });
    }
  }

  return response;
}
