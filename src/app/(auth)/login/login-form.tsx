"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { loginAction, type FormState } from "@/app/actions";
import { Alert } from "@/components/ui";

const initial: FormState = { errors: {} };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? "Signing in…" : "Sign in"}
    </button>
  );
}

export default function LoginForm() {
  const [state, formAction] = useActionState(loginAction, initial);
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.errors._ ? <Alert tone="error">{state.errors._}</Alert> : null}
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
          defaultValue={state.values?.email}
          className="input"
          placeholder="you@clinic.in"
        />
        {state.errors.email ? (
          <p className="mt-1 text-xs font-medium text-red-600">{state.errors.email}</p>
        ) : null}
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
        {state.errors.password ? (
          <p className="mt-1 text-xs font-medium text-red-600">{state.errors.password}</p>
        ) : null}
      </div>
      <SubmitButton />
    </form>
  );
}
