"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
        callbackURL: "/",
      });

      if (result.error) {
        setError("Sign-in failed. Check your details and try again.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Sign-in is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleResendVerification() {
    setResendMessage("");
    if (!email.trim()) {
      setResendMessage("Enter your email address first.");
      return;
    }

    setResendBusy(true);
    try {
      const result = await authClient.sendVerificationEmail({
        email: email.trim(),
        callbackURL: "/",
      });
      if (result.error) {
        setResendMessage(
          result.error.status === 429
            ? "Too many requests. Wait before requesting another verification email."
            : "The request could not be completed. Please try again later.",
        );
        return;
      }
      setResendMessage(
        "If this address belongs to an account that needs verification, a message will be sent. Check your inbox and spam folder.",
      );
    } catch {
      setResendMessage(
        "The request could not be completed. If you requested a link recently, wait before trying again.",
      );
    } finally {
      setResendBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
        <p className="text-sm font-medium text-neutral-500">ContractLens</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          Sign in to continue to your workspace.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 block text-sm font-medium" htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-neutral-600 dark:border-neutral-700"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-neutral-600 dark:border-neutral-700"
            />
          </div>
          {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-neutral-900"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={handleResendVerification}
            disabled={resendBusy}
            className="text-sm font-medium text-neutral-700 underline disabled:opacity-60 dark:text-neutral-300"
          >
            {resendBusy ? "Requesting verification email…" : "Resend verification email"}
          </button>
          {resendMessage ? <p role="status" className="text-sm text-neutral-600 dark:text-neutral-400">{resendMessage}</p> : null}
        </div>

        <p className="mt-6 text-sm text-neutral-600 dark:text-neutral-400">
          New to ContractLens? <Link className="font-medium text-neutral-900 underline dark:text-white" href="/sign-up">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
