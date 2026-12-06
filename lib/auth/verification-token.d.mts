export function hashEmailVerificationToken(token: string): string;
export function recordEmailVerificationToken(
  prisma: unknown,
  userId: string,
  token: string,
  expiresInSeconds: number,
): Promise<void>;
export function consumeEmailVerificationToken(
  prisma: unknown,
  userId: string,
  token: string,
): Promise<void>;
