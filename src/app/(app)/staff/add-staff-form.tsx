"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { addStaffAction, type FormState } from "@/app/actions";
import { Alert } from "@/components/ui";

const initial: FormState = { errors: {} };

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? "Creating login…" : "Create receptionist login"}
    </button>
  );
}

export default function AddStaffForm() {
  const [state, formAction] = useActionState(addStaffAction, initial);
  const e = state.errors;
  const v = state.values ?? {};
  return (
    <form action={formAction} className="space-y-3.5" noValidate>
      {state.message && !e._ ? <Alert tone="success">{state.message}</Alert> : null}
      {e._ ? <Alert tone="error">{e._}</Alert> : null}
      <div>
        <label className="label" htmlFor="staffName">Full name</label>
        <input id="staffName" name="fullName" className="input" defaultValue={v.fullName} placeholder="Priya Sharma" required />
        {e.fullName ? <p className="mt-1 text-xs font-medium text-red-600">{e.fullName}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor="staffEmail">Email</label>
        <input id="staffEmail" name="email" type="email" className="input" defaultValue={v.email} placeholder="front.desk@clinic.in" required />
        {e.email ? <p className="mt-1 text-xs font-medium text-red-600">{e.email}</p> : null}
      </div>
      <div>
        <label className="label" htmlFor="staffPassword">Temporary password</label>
        <input id="staffPassword" name="password" type="text" className="input" minLength={8} placeholder="At least 8 characters" required />
        {e.password ? <p className="mt-1 text-xs font-medium text-red-600">{e.password}</p> : null}
      </div>
      <Save />
    </form>
  );
}
