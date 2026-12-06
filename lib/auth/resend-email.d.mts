export function sendResendVerificationEmail(
  input: {
    user: { id: string; email: string };
    url: string;
  },
  options?: {
    env?: Record<string, string | undefined>;
    fetchImpl?: typeof fetch;
  },
): Promise<{ delivered: true }>;
