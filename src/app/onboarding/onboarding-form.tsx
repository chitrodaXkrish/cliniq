"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createClinicAction, type FormState } from "@/app/actions";
import { Alert, Card, Field } from "@/components/ui";

const initial: FormState = { errors: {} };

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Creating clinic…" : "Create clinic workspace"}
    </button>
  );
}

export default function OnboardingForm({ defaultDoctorName }: { defaultDoctorName: string }) {
  const [state, formAction] = useActionState(createClinicAction, initial);
  const e = state.errors;
  const v = state.values ?? {};
  return (
    <form action={formAction} className="space-y-6" noValidate>
      {e._ ? <Alert tone="error">{e._}</Alert> : null}

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-navy">Clinic</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Clinic name" htmlFor="name" error={e.name} className="sm:col-span-2">
            <input id="name" name="name" className="input" defaultValue={v.name} placeholder="Rao Family Clinic" required />
          </Field>
          <Field label="Phone" htmlFor="phone" error={e.phone}>
            <input id="phone" name="phone" className="input" defaultValue={v.phone} placeholder="+91 98400 12345" inputMode="tel" required />
          </Field>
          <Field label="Clinic email (optional)" htmlFor="email" error={e.email}>
            <input id="email" name="email" type="email" className="input" defaultValue={v.email} placeholder="front.desk@clinic.in" />
          </Field>
          <Field label="Address" htmlFor="addressLine1" error={e.addressLine1} className="sm:col-span-2">
            <input id="addressLine1" name="addressLine1" className="input" defaultValue={v.addressLine1} placeholder="Shop 3, 12th Main Road" required />
          </Field>
          <Field label="City" htmlFor="city" error={e.city}>
            <input id="city" name="city" className="input" defaultValue={v.city} placeholder="Bengaluru" required />
          </Field>
          <Field label="State" htmlFor="state" error={e.state}>
            <input id="state" name="state" className="input" defaultValue={v.state} placeholder="Karnataka" required />
          </Field>
          <Field label="PIN code" htmlFor="pincode" error={e.pincode}>
            <input id="pincode" name="pincode" className="input" defaultValue={v.pincode} placeholder="560034" inputMode="numeric" maxLength={6} required />
          </Field>
          <Field label="Consultation fee (₹)" htmlFor="consultationFee" error={e.consultationFee}>
            <input id="consultationFee" name="consultationFee" className="input" defaultValue={v.consultationFee ?? "500"} inputMode="decimal" required />
          </Field>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-navy">Doctor details</h2>
        <p className="mt-1 text-xs text-muted">Printed on the prescription header.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Name as printed" htmlFor="doctorDisplayName" error={e.doctorDisplayName}>
            <input id="doctorDisplayName" name="doctorDisplayName" className="input" defaultValue={v.doctorDisplayName ?? defaultDoctorName} placeholder="Dr. Ananya Rao" required />
          </Field>
          <Field label="Qualifications" htmlFor="qualifications" error={e.qualifications}>
            <input id="qualifications" name="qualifications" className="input" defaultValue={v.qualifications} placeholder="MBBS, MD (General Medicine)" required />
          </Field>
          <Field label="Medical registration number" htmlFor="registrationNumber" error={e.registrationNumber}>
            <input id="registrationNumber" name="registrationNumber" className="input" defaultValue={v.registrationNumber} placeholder="KMC 123456" required />
          </Field>
          <Field label="Languages spoken" htmlFor="languages" error={e.languages} hint="Comma separated">
            <input id="languages" name="languages" className="input" defaultValue={v.languages ?? "English, Hindi, Kannada"} />
          </Field>
        </div>
      </Card>

      <div className="flex items-center justify-between gap-4">
        <p className="text-xs text-muted">
          Your clinic data is stored in its own row-level security boundary.
        </p>
        <Save />
      </div>
    </form>
  );
}
