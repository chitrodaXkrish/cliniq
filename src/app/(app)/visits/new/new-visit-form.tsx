"use client";

import Link from "@/components/nav-link";
import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { createVisitAction, patientHistoryAction, type VisitFormState } from "@/app/visit-actions";
import type { VisitHistoryNote } from "@/lib/visits";
import { Alert, Card, Field } from "@/components/ui";
import PastRecordsNote from "./past-records-note";
import PrescriptionEditor from "./prescription-editor";

const initial: VisitFormState = { errors: {} };

type PatientOption = { id: string; label: string };

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Saving visit…" : "Save visit"}
    </button>
  );
}

export default function NewVisitForm({
  patients,
  defaultPatientId,
  defaultFee,
  initialHistory,
}: {
  patients: PatientOption[];
  defaultPatientId?: string;
  defaultFee: string;
  initialHistory?: VisitHistoryNote | null;
}) {
  const [state, formAction] = useActionState(createVisitAction, initial);
  const e = state.errors;
  const v = state.values ?? {};
  const [paid, setPaid] = useState((v.paymentStatus ?? "pending") === "paid");
  const [note, setNote] = useState<VisitHistoryNote | null>(initialHistory ?? null);
  const [loadingNote, startNote] = useTransition();

  function loadNote(patientId: string) {
    if (!patientId) {
      setNote(null);
      return;
    }
    startNote(async () => {
      setNote(await patientHistoryAction(patientId));
    });
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {e._ ? <Alert tone="error">{e._}</Alert> : null}

      <PastRecordsNote note={note} loading={loadingNote} />

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-navy">Patient</h2>
        <div className="mt-4">
          <Field label="Who is this visit for?" htmlFor="patientId" error={e.patientId}>
            <select
              id="patientId"
              name="patientId"
              className="input"
              defaultValue={v.patientId ?? defaultPatientId ?? ""}
              onChange={(ev) => loadNote(ev.target.value)}
              required
            >
              <option value="" disabled>
                Select a patient
              </option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-navy">Vitals at arrival</h2>
        <p className="mt-1 text-xs text-muted">Leave anything that was not measured blank.</p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Temperature (°C)" htmlFor="temperatureC" error={e.temperatureC}>
            <input id="temperatureC" name="temperatureC" className="input" defaultValue={v.temperatureC} inputMode="decimal" placeholder="37.0" />
          </Field>
          <Field label="Systolic (mmHg)" htmlFor="systolic" error={e.systolic}>
            <input id="systolic" name="systolic" className="input" defaultValue={v.systolic} inputMode="numeric" placeholder="120" />
          </Field>
          <Field label="Diastolic (mmHg)" htmlFor="diastolic" error={e.diastolic}>
            <input id="diastolic" name="diastolic" className="input" defaultValue={v.diastolic} inputMode="numeric" placeholder="80" />
          </Field>
          <Field label="Pulse (bpm)" htmlFor="pulseBpm" error={e.pulseBpm}>
            <input id="pulseBpm" name="pulseBpm" className="input" defaultValue={v.pulseBpm} inputMode="numeric" placeholder="78" />
          </Field>
          <Field label="SpO₂ (%)" htmlFor="spo2" error={e.spo2}>
            <input id="spo2" name="spo2" className="input" defaultValue={v.spo2} inputMode="numeric" placeholder="98" />
          </Field>
          <Field label="Respiratory rate (/min)" htmlFor="respiratoryRate" error={e.respiratoryRate}>
            <input id="respiratoryRate" name="respiratoryRate" className="input" defaultValue={v.respiratoryRate} inputMode="numeric" placeholder="16" />
          </Field>
          <Field label="Weight (kg)" htmlFor="weightKg" error={e.weightKg}>
            <input id="weightKg" name="weightKg" className="input" defaultValue={v.weightKg} inputMode="decimal" placeholder="68.5" />
          </Field>
          <Field label="Height (cm)" htmlFor="heightCm" error={e.heightCm}>
            <input id="heightCm" name="heightCm" className="input" defaultValue={v.heightCm} inputMode="decimal" placeholder="165" />
          </Field>
          <Field label="Blood sugar (mg/dL)" htmlFor="bloodSugar" error={e.bloodSugar}>
            <input id="bloodSugar" name="bloodSugar" className="input" defaultValue={v.bloodSugar} inputMode="numeric" placeholder="110" />
          </Field>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-navy">Consultation notes</h2>
        <div className="mt-4 grid gap-4">
          <Field label="Chief complaint" htmlFor="chiefComplaint" error={e.chiefComplaint}>
            <textarea id="chiefComplaint" name="chiefComplaint" rows={2} className="input" defaultValue={v.chiefComplaint} placeholder="Fever and body ache for 3 days" required />
          </Field>
          <Field label="History" htmlFor="history" error={e.history}>
            <textarea id="history" name="history" rows={2} className="input" defaultValue={v.history} placeholder="Onset, duration, past episodes, current medication" />
          </Field>
          <Field label="Examination findings" htmlFor="examination" error={e.examination}>
            <textarea id="examination" name="examination" rows={2} className="input" defaultValue={v.examination} placeholder="Throat congested, chest clear, no lymphadenopathy" />
          </Field>
          <Field label="Diagnosis" htmlFor="diagnosis" error={e.diagnosis}>
            <textarea id="diagnosis" name="diagnosis" rows={2} className="input" defaultValue={v.diagnosis} placeholder="Acute viral pharyngitis" />
          </Field>
          <Field label="Advice" htmlFor="advice" error={e.advice}>
            <textarea id="advice" name="advice" rows={2} className="input" defaultValue={v.advice} placeholder="Rest, fluids, paracetamol as needed" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Follow-up date" htmlFor="followUpDate" error={e.followUpDate}>
              <input id="followUpDate" name="followUpDate" type="date" className="input" defaultValue={v.followUpDate} />
            </Field>
            <Field label="Internal notes" htmlFor="notes" error={e.notes}>
              <input id="notes" name="notes" className="input" defaultValue={v.notes} placeholder="Visible to the clinic team only" />
            </Field>
          </div>
        </div>
      </Card>

      <PrescriptionEditor initial={v.prescription} />

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-navy">Fee</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Consultation fee (₹)" htmlFor="consultationFee" error={e.consultationFee}>
            <input id="consultationFee" name="consultationFee" className="input" defaultValue={v.consultationFee ?? defaultFee} inputMode="decimal" required />
          </Field>
          <Field label="Payment" htmlFor="paymentStatus" error={e.paymentStatus}>
            <select
              id="paymentStatus"
              name="paymentStatus"
              className="input"
              defaultValue={v.paymentStatus ?? "pending"}
              onChange={(ev) => setPaid(ev.target.value === "paid")}
            >
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
            </select>
          </Field>
          <Field label="Method" htmlFor="paymentMethod" error={e.paymentMethod}>
            <select id="paymentMethod" name="paymentMethod" className="input" defaultValue={v.paymentMethod ?? "cash"} disabled={!paid}>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank">Bank transfer</option>
              <option value="other">Other</option>
            </select>
          </Field>
        </div>
      </Card>

      <div className="flex items-center justify-end gap-3">
        <Link href="/visits" className="btn-ghost">
          Cancel
        </Link>
        <Save />
      </div>
    </form>
  );
}
