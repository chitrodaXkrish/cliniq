"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useDemoStore } from "@/lib/demo-store";
import { Alert } from "@/components/ui";

export default function LoginForm() {
  const { login } = useDemoStore();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setPending(true);
    const data = new FormData(event.currentTarget);
    const destination = login(String(data.get("email") ?? ""), String(data.get("password") ?? ""));
    if (!destination) { setError("Email or password is incorrect"); setPending(false); return; }
    router.replace(destination);
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="input"
          placeholder="you@clinic.in"
        />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
          placeholder="••••••••"
        />
      </div>
      <button type="submit" className="btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
