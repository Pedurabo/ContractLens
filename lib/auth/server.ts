import "server-only";

import { betterAuth, type BetterAuthOptions } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { customSession } from "better-auth/plugins";
import { sendResendVerificationEmail } from "@/lib/auth/resend-email.mjs";
import {
  consumeEmailVerificationSendAllowance,
  consumeEmailVerificationToken,
  recordEmailVerificationToken,
} from "@/lib/auth/verification-token.mjs";

function verificationTokenLifetimeSeconds(): number {
  const configured = Number(process.env.EMAIL_VERIFICATION_EXPIRES_IN_SECONDS ?? 3600);
  if (!Number.isSafeInteger(configured) || configured < 1 || configured > 86_400) {
    throw new Error("EMAIL_VERIFICATION_EXPIRES_IN_SECONDS must be between 1 and 86400.");
  }
  return configured;
}

function createAuth(
  prisma: typeof import("@/lib/prisma").prisma,
  secret: string,
  baseURL: string,
  trustedOrigins: string[] | undefined,
) {
  const options = {
    appName: "ContractLens",
    baseURL,
    secret,
    database: prismaAdapter(prisma, { provider: "postgresql" as const }),
    trustedOrigins,
    emailAndPassword: {
      enabled: true,
      disableSignUp: false,
      autoSignIn: false,
      requireEmailVerification: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url, token }) => {
        const expiresIn = verificationTokenLifetimeSeconds();
        await consumeEmailVerificationSendAllowance(prisma, user.id);
        await recordEmailVerificationToken(prisma, user.id, token, expiresIn);
        await sendResendVerificationEmail({ user, url });
      },
      beforeEmailVerification: async (user, request) => {
        const token = request ? new URL(request.url).searchParams.get("token") : null;
        await consumeEmailVerificationToken(prisma, user.id, token ?? "");
      },
      sendOnSignUp: true,
      autoSignInAfterVerification: false,
      expiresIn: verificationTokenLifetimeSeconds(),
      afterEmailVerification: async (user) => {
        await prisma.contractLensPrincipal.updateMany({
          where: {
            authUserId: user.id,
            status: "PENDING_EMAIL_VERIFICATION",
          },
          data: { status: "ACTIVE" },
        });
      },
    },
    // Better Auth adds a per-IP process-local limit. A separate atomic
    // per-account quota below is stored in the existing verification table,
    // so repeated sends are also bounded across application instances.
    rateLimit: {
      customRules: {
        "/send-verification-email": { window: 60, max: 3 },
      },
    },
    session: {
      expiresIn: 60 * 60,
      updateAge: 60,
      cookieCache: { enabled: false },
    },
    advanced: {
      useSecureCookies: process.env.NODE_ENV === "production",
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
      },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await prisma.contractLensPrincipal.upsert({
              where: { authUserId: user.id },
              create: {
                id: user.id,
                authUserId: user.id,
                principalType: "INTERNAL",
                status: user.emailVerified ? "ACTIVE" : "PENDING_EMAIL_VERIFICATION",
              },
              update: {},
            });
          },
        },
        update: {
          after: async (user) => {
            // Activation is driven only by Better Auth's persisted verification state.
            // No user-supplied sign-up field or client-side flag can activate a principal.
            if (user.emailVerified) {
              await prisma.contractLensPrincipal.updateMany({
                where: {
                  authUserId: user.id,
                  status: "PENDING_EMAIL_VERIFICATION",
                },
                data: { status: "ACTIVE" },
              });
            }
          },
        },
      },
    },
  } satisfies BetterAuthOptions;

  return betterAuth({
    ...options,
    // Never serialize Better Auth's bearer session token or device/network
    // metadata through the browser-facing session-introspection endpoint.
    // Internal server-side session validation continues to use Better Auth.
    plugins: [
      customSession(async ({ user, session }) => ({
        session: {
          id: session.id,
          userId: session.userId,
          expiresAt: session.expiresAt,
          createdAt: session.createdAt,
          updatedAt: session.updatedAt,
        },
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          emailVerified: user.emailVerified,
          image: user.image,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      }), options),
      nextCookies(),
    ],
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

let authInstance: AuthInstance | undefined;

/**
 * Lazily create Better Auth so build-time module evaluation does not require
 * deployment secrets. Requests fail closed until both runtime settings exist.
 */
export async function getAuth(): Promise<AuthInstance> {
  if (authInstance) return authInstance;

  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;

  if (!secret || secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must be configured with at least 32 characters.");
  }

  if (!baseURL) {
    throw new Error("BETTER_AUTH_URL must be configured explicitly.");
  }

  const trustedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  // Defer database client construction until a real auth request needs it.
  const { prisma } = await import("@/lib/prisma");

  const instance = createAuth(
    prisma,
    secret,
    baseURL,
    trustedOrigins.length > 0 ? trustedOrigins : undefined,
  );

  authInstance = instance;
  return instance;
}
