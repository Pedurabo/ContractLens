"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useSignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  const { signUp, fetchStatus } = useSignUp();
  const isLoaded = fetchStatus !== "fetching";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [verificationPending, setVerificationPending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!isLoaded || !signUp) {
      setError("Sign-up is temporarily unavailable. Please try again.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const nameParts = name.trim().split(/\s+/);
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ");

    if (!firstName) {
      setError("Enter your full name.");
      return;
    }

    setBusy(true);
    let signupSubmitted = false;

    try {
      const signUpResult = await signUp.password({
        firstName,
        lastName,
        emailAddress: normalizedEmail,
        password,
      });

      if (signUpResult.error) {
        setError(
          "Account creation could not be completed. Check your details and try again.",
        );
        return;
      }

      signupSubmitted = true;
      setEmail(normalizedEmail);
      setPassword("");
      setVerificationPending(true);

      const verificationResult =
        await signUp.verifications.sendEmailCode();

      if (verificationResult.error) {
        setError(
          "Your account details were submitted, but a verification code could not be sent. Use Resend verification code to try again.",
        );
        return;
      }

      setSuccess(
        "A verification code has been requested. Check your email and enter the code below.",
      );
    } catch {
      if (signupSubmitted) {
        setError(
          "Your account details were submitted, but verification could not be completed. Use Resend verification code to try again.",
        );
      } else {
        setError(
          "Account creation could not be completed. Check your details and try again.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!isLoaded || !signUp) {
      setError("Verification is temporarily unavailable. Please try again.");
      return;
    }

    if (!code.trim()) {
      setError("Enter the verification code.");
      return;
    }

    setBusy(true);

    try {
      const result = await signUp.verifications.verifyEmailCode({
        code: code.trim(),
      });

      if (result.error) {
        setError(
          "The verification code could not be accepted. Check it and try again.",
        );
        return;
      }

      if (signUp.verifications.emailAddress.status === "verified") {
        // Deliberately do not call signUp.finalize().
        // Trusted webhook provisioning must establish the internal account mapping first.
        setVerified(true);
        setVerificationPending(false);
        setCode("");
        setSuccess(
          "Email verification is complete. ContractLens account provisioning is not yet confirmed. Sign-in will be available after your internal account has been provisioned.",
        );
      } else {
        setError(
          "Email verification is not complete yet. Follow the instructions and try again.",
        );
      }
    } catch {
      setError(
        "The verification code could not be accepted. Check it and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setError("");
    setSuccess("");

    if (!isLoaded || !signUp) {
      setError("Verification is temporarily unavailable. Please try again.");
      return;
    }

    setResendBusy(true);

    try {
      const result = await signUp.verifications.sendEmailCode();

      if (result.error) {
        setError(
          "A new verification code could not be requested. Wait before trying again.",
        );
        return;
      }

      setSuccess(
        "If another verification code can be sent, it will arrive by email. Check your inbox and spam folder.",
      );
    } catch {
      setError(
        "A new verification code could not be requested. Wait before trying again.",
      );
    } finally {
      setResendBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
        <p className="text-sm font-medium text-neutral-500">ContractLens</p>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          {verified
            ? "Email verified"
            : verificationPending
              ? "Verify your email"
              : "Create your account"}
        </h1>

        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          {verified
            ? "Your email verification is complete. Workspace access is assigned separately."
            : verificationPending
              ? `Enter the verification code sent to ${email}.`
              : "Create an account to begin. Workspace access is assigned separately."}
        </p>

        {!verificationPending && !verified ? (
          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="name">
                Full name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-neutral-600 dark:border-neutral-700"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="email">
                Email
              </label>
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
              <label className="mb-2 block text-sm font-medium" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={15}
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-neutral-600 dark:border-neutral-700"
              />
              <p className="mt-1 text-xs text-neutral-500">
                Use at least 15 characters.
              </p>
            </div>

            <div id="clerk-captcha" />

            {error ? (
              <p role="alert" className="text-sm text-red-600">{error}</p>
            ) : null}

            <button
              type="submit"
              disabled={busy || !isLoaded}
              className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-neutral-900"
            >
              {busy ? "Creating account..." : "Create account"}
            </button>
          </form>
        ) : null}

        {verificationPending ? (
          <form className="mt-8 space-y-5" onSubmit={handleVerify}>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="code">
                Verification code
              </label>
              <input
                id="code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={20}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-neutral-600 dark:border-neutral-700"
              />
            </div>

            {error ? (
              <p role="alert" className="text-sm text-red-600">{error}</p>
            ) : null}

            <button
              type="submit"
              disabled={busy || !isLoaded}
              className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-neutral-900"
            >
              {busy ? "Verifying..." : "Verify email"}
            </button>

            <button
              type="button"
              onClick={handleResend}
              disabled={resendBusy || busy || !isLoaded}
              className="text-sm font-medium text-neutral-700 underline disabled:opacity-60 dark:text-neutral-300"
            >
              {resendBusy ? "Requesting code..." : "Resend verification code"}
            </button>
          </form>
        ) : null}

        {success ? (
          <p role="status" className="mt-4 text-sm text-green-700 dark:text-green-400">
            {success}
          </p>
        ) : null}

        {error && verified ? (
          <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>
        ) : null}

        <p className="mt-6 text-sm text-neutral-600 dark:text-neutral-400">
          Already registered?{" "}
          <Link
            className="font-medium text-neutral-900 underline dark:text-white"
            href="/sign-in"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}