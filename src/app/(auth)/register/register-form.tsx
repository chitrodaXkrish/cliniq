"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { registerAction, type FormState } from "@/app/actions";
import { Alert } from "@/components/ui";

const initial: FormState = { errors: {} };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? "Creating account…" : "Continue"}
    </button>
  );
}

export default function RegisterForm() {
  const [state, formAction] = useActionState(registerAction, initial);
  const err = state.errors;
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {err._ ? <Alert tone="error">{err._}</Alert> : null}
      <div>
        <label className="label" htmlFor="fullName">
          Your name
        </label>
        <input
          id="fullName"
          name="fullName"
          required
          defaultValue={state.values?.fullName}
          className="input"
          placeholder="Dr. Ananya Rao"
          autoComplete="name"
        />
        {err.fullName ? <p className="mt-1 text-xs font-medium text-red-600">{err.fullName}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          defaultValue={state.values?.email}
          className="input"
          placeholder="you@clinic.in"
          autoComplete="email"
        />
        {err.email ? <p className="mt-1 text-xs font-medium text-red-600">{err.email}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          className="input"
          placeholder="At least 8 characters"
          autoComplete="new-password"
        />
        {err.password ? <p className="mt-1 text-xs font-medium text-red-600">{err.password}</p> : null}
      </div>
      <SubmitButton />
      <p className="text-xs leading-relaxed text-muted">
        By continuing you agree to handle patient data according to your clinic&apos;s privacy
        policy and applicable Indian law (DPDP Act).
      </p>
    </form>
  );
}
