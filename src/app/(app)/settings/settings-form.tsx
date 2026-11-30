"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { updateClinicAction, type FormState } from "@/app/actions";
import { Alert, Card, Field } from "@/components/ui";

export type ClinicSettings = {
  name: string;
  doctor_display_name: string | null;
  phone: string | null;
  email: string | null;
  address_line1: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  consultation_fee: string;
  languages: string[] | null;
  qualifications: string | null;
  registration_number: string | null;
};

const initial: FormState = { errors: {} };

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Saving…" : "Save changes"}
    </button>
  );
}

export default function SettingsForm({ clinic }: { clinic: ClinicSettings }) {
  const [state, formAction] = useActionState(updateClinicAction, initial);
  const e = state.errors;
  const v = state.values ?? {};
  const langDefault = v.languages ?? (clinic.languages ?? []).join(", ");
  const fee = String(Number(clinic.consultation_fee));

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.message && !state.errors._ ? <Alert tone="success">{state.message}</Alert> : null}
      <Card className="p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Clinic name" htmlFor="name" error={e.name} className="sm:col-span-2">
            <input id="name" name="name" className="input" defaultValue={v.name ?? clinic.name} required />
          </Field>
          <Field label="Doctor name as printed" htmlFor="doctorDisplayName" error={e.doctorDisplayName}>
            <input id="doctorDisplayName" name="doctorDisplayName" className="input" defaultValue={v.doctorDisplayName ?? clinic.doctor_display_name ?? ""} required />
          </Field>
          <Field label="Qualifications" htmlFor="qualifications" error={e.qualifications}>
            <input id="qualifications" name="qualifications" className="input" defaultValue={v.qualifications ?? clinic.qualifications ?? ""} required />
          </Field>
          <Field label="Medical registration number" htmlFor="registrationNumber" error={e.registrationNumber}>
            <input id="registrationNumber" name="registrationNumber" className="input" defaultValue={v.registrationNumber ?? clinic.registration_number ?? ""} required />
          </Field>
          <Field label="Consultation fee (₹)" htmlFor="consultationFee" error={e.consultationFee}>
            <input id="consultationFee" name="consultationFee" className="input" defaultValue={v.consultationFee ?? fee} inputMode="decimal" required />
          </Field>
          <Field label="Phone" htmlFor="phone" error={e.phone}>
            <input id="phone" name="phone" className="input" defaultValue={v.phone ?? clinic.phone ?? ""} required />
          </Field>
          <Field label="Email" htmlFor="email" error={e.email}>
            <input id="email" name="email" className="input" defaultValue={v.email ?? clinic.email ?? ""} />
          </Field>
          <Field label="Address" htmlFor="addressLine1" error={e.addressLine1} className="sm:col-span-2">
            <input id="addressLine1" name="addressLine1" className="input" defaultValue={v.addressLine1 ?? clinic.address_line1 ?? ""} required />
          </Field>
          <Field label="City" htmlFor="city" error={e.city}>
            <input id="city" name="city" className="input" defaultValue={v.city ?? clinic.city ?? ""} required />
          </Field>
          <Field label="State" htmlFor="state" error={e.state}>
            <input id="state" name="state" className="input" defaultValue={v.state ?? clinic.state ?? ""} required />
          </Field>
          <Field label="PIN code" htmlFor="pincode" error={e.pincode}>
            <input id="pincode" name="pincode" className="input" defaultValue={v.pincode ?? clinic.pincode ?? ""} maxLength={6} required />
          </Field>
          <Field label="Languages" htmlFor="languages" error={e.languages} hint="Comma separated">
            <input id="languages" name="languages" className="input" defaultValue={langDefault} />
          </Field>
        </div>
      </Card>
      <div className="flex justify-end">
        <Save />
      </div>
    </form>
  );
}
