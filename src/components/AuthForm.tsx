"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type AuthMode = "signin" | "signup";

async function responseJson<T>(response: Response): Promise<T> {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Something went wrong.");
  return data as T;
}

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    if (mode === "signup" && password !== String(formData.get("confirmPassword") ?? "")) {
      setError("Passwords do not match.");
      setSubmitting(false);
      return;
    }

    try {
      await responseJson(await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.get("email"), password }),
      }));
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not authenticate.");
    } finally {
      setSubmitting(false);
    }
  }

  const isSignup = mode === "signup";
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link href="/" className="auth-brand"><span className="brand-mark"><span aria-hidden="true">$</span></span> Spendly</Link>
        <h1>{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-description">{isSignup ? "Start managing your finances with Spendly." : "Sign in to continue to your finances."}</p>
        <form className="auth-form" onSubmit={submit}>
          <div className="form-field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" maxLength={254} required />
          </div>
          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={12} maxLength={128} required />
            {isSignup && <span className="auth-hint">Use at least 12 characters.</span>}
          </div>
          {isSignup && <div className="form-field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
          </div>}
          {error && <div role="alert" className="notice" style={{ margin: 0 }}>{error}</div>}
          <button type="submit" className={`primary-button auth-submit ${submitting ? "button-disabled" : ""}`} disabled={submitting}>
            {submitting ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="auth-switch">
          {isSignup ? "Already have an account?" : "New to Spendly?"}{" "}
          <Link href={isSignup ? "/sign-in" : "/sign-up"}>{isSignup ? "Sign in" : "Create an account"}</Link>
        </p>
      </section>
    </main>
  );
}
