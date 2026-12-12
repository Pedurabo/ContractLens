export const ABSOLUTE_SESSION_LIFETIME_MS = 12 * 60 * 60 * 1000;

/**
 * Applies the approved absolute-lifetime policy to a database-backed session.
 * Clerk session validation separately enforces the one-hour inactivity expiry.
 *
 * @param {{ createdAt: Date | string, expiresAt: Date | string } | null | undefined} session
 * @param {number} [now]
 */
export function isSessionWithinPolicy(session, now = Date.now()) {
  if (!session || !Number.isFinite(now)) return false;

  const createdAt = new Date(session.createdAt).getTime();
  const expiresAt = new Date(session.expiresAt).getTime();

  if (!Number.isFinite(createdAt) || !Number.isFinite(expiresAt)) return false;
  if (createdAt > now || expiresAt <= now) return false;

  return now < createdAt + ABSOLUTE_SESSION_LIFETIME_MS;
}
