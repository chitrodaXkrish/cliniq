"use client";

import Link from "@/components/nav-link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createPatientAction, type FormState } from "@/app/actions";
import { Alert, Card, Field } from "@/components/ui";

const initial: FormState = { errors: {} };

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Saving…" : "Save patient"}
    </button>
  );
}

export default function NewPatientForm() {
  const [state, formAction] = useActionState(createPatientAction, initial);
  const e = state.errors;
  const dup = state.duplicateHint;
  const v = dup?.values ?? state.values ?? {};

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {e._ ? <Alert tone="error">{e._}</Alert> : null}
      {state.message && dup ? (
        <Alert tone="warning">
          <p className="font-medium">{state.message}</p>
          <ul className="mt-2 space-y-1.5">
            {dup.matches.map((m) => (
              <li key={m.id}>
                <Link href={`/patients/${m.id}`} className="underline underline-offset-2">
                  {m.full_name} · {m.patient_code} · {m.phone ?? "no phone"}
                </Link>
              </li>
            ))}
          </ul>
          <label className="mt-3 flex items-start gap-2 text-xs">
            <input type="checkbox" name="confirmDuplicate" value="yes" className="mt-0.5" />
            <span>This is a different person — register a new record anyway.</span>
          </label>
        </Alert>
      ) : null}

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-navy">Patient details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="fullName" error={e.fullName}>
            <input id="fullName" name="fullName" className="input" defaultValue={v.fullName} placeholder="Meera Krishnan" required autoComplete="off" />
          </Field>
          <Field label="Mobile number" htmlFor="phone" error={e.phone}>
            <input id="phone" name="phone" className="input" defaultValue={v.phone} placeholder="98400 12345" inputMode="tel" required autoComplete="off" />
          </Field>
          <Field label="Date of birth" htmlFor="dateOfBirth" error={e.dateOfBirth} hint="Used to show age in the register">
            <input id="dateOfBirth" name="dateOfBirth" type="date" className="input" defaultValue={v.dateOfBirth} max={new Date().toISOString().slice(0, 10)} />
          </Field>
          <Field label="Gender" htmlFor="gender" error={e.gender}>
            <select id="gender" name="gender" className="input" defaultValue={v.gender ?? ""}>
              <option value="">Not specified</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </Field>
          <Field label="Email (optional)" htmlFor="email" error={e.email}>
            <input id="email" name="email" type="email" className="input" defaultValue={v.email} placeholder="patient@email.com" />
          </Field>
          <Field label="Blood group (optional)" htmlFor="bloodGroup" error={e.bloodGroup}>
            <input id="bloodGroup" name="bloodGroup" className="input" defaultValue={v.bloodGroup} placeholder="B+" />
          </Field>
          <Field label="Address (optional)" htmlFor="address" error={e.address} className="sm:col-span-2">
            <input id="address" name="address" className="input" defaultValue={v.address} placeholder="Door no, street, area" />
          </Field>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-navy">Medical notes</h2>
        <p className="mt-1 text-xs text-muted">Visible to the clinic team only.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Known allergies" htmlFor="allergies" error={e.allergies}>
            <input id="allergies" name="allergies" className="input" defaultValue={v.allergies} placeholder="Penicillin, sulfa drugs" />
          </Field>
          <Field label="Chronic conditions" htmlFor="chronicConditions" error={e.chronicConditions}>
            <input id="chronicConditions" name="chronicConditions" className="input" defaultValue={v.chronicConditions} placeholder="Type 2 diabetes, hypertension" />
          </Field>
          <Field label="Emergency contact name" htmlFor="emergencyContactName" error={e.emergencyContactName}>
            <input id="emergencyContactName" name="emergencyContactName" className="input" defaultValue={v.emergencyContactName} />
          </Field>
          <Field label="Emergency contact phone" htmlFor="emergencyContactPhone" error={e.emergencyContactPhone}>
            <input id="emergencyContactPhone" name="emergencyContactPhone" className="input" defaultValue={v.emergencyContactPhone} inputMode="tel" />
          </Field>
          <Field label="Front-desk notes" htmlFor="notes" error={e.notes} className="sm:col-span-2">
            <textarea id="notes" name="notes" rows={3} className="input" defaultValue={v.notes} placeholder="Anything the team should know before the visit" />
          </Field>
        </div>
      </Card>

      <div className="flex items-center justify-end gap-3">
        <Link href="/patients" className="btn-ghost">
          Cancel
        </Link>
        <Save />
      </div>
    </form>
  );
}
