"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { prescriptionSchema, visitSchema, zodErrors, type FieldErrors } from "@/lib/validation";
import {
  createVisit,
  getVisitHistoryNote,
  recordPayment,
  setVisitStatus,
  type Prescription,
  type VisitHistoryNote,
} from "@/lib/visits";

export type VisitFormState = {
  errors: FieldErrors;
  values?: Record<string, string>;
  message?: string;
};

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

const visitKeys = [
  "patientId",
  "chiefComplaint",
  "history",
  "examination",
  "diagnosis",
  "advice",
  "followUpDate",
  "consultationFee",
  "paymentStatus",
  "paymentMethod",
  "notes",
  "temperatureC",
  "systolic",
  "diastolic",
  "pulseBpm",
  "spo2",
  "respiratoryRate",
  "weightKg",
  "heightCm",
  "bloodSugar",
  "prescription",
];

export async function createVisitAction(
  _prev: VisitFormState,
  fd: FormData,
): Promise<VisitFormState> {
  const session = await requireSession();
  if (session.isMock) return { errors: { _: "The demo account is read-only" } };
  if (!session.clinicId) redirect("/onboarding");

  const values: Record<string, string> = {};
  for (const key of visitKeys) values[key] = str(fd, key);

  const parsed = visitSchema.safeParse(values);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };
  const d = parsed.data;

  let prescription: Prescription = { items: [], instructions: null };
  if (values.prescription) {
    let raw: unknown;
    try {
      raw = JSON.parse(values.prescription);
    } catch {
      return { errors: { _: "Prescription could not be read. Remove the rows and add them again." }, values };
    }
    const rx = prescriptionSchema.safeParse(raw);
    if (!rx.success) {
      const first = rx.error.issues[0];
      return {
        errors: {
          _: `Prescription: ${first?.message ?? "check the medicine rows"}${
            first?.path?.[0] === "items" ? ` (row ${Number(first.path[1]) + 1})` : ""
          }`,
        },
        values,
      };
    }
    prescription = { items: rx.data.items, instructions: rx.data.instructions ?? null };
  }

  const created = await createVisit(
    { clinicId: session.clinicId, userId: session.userId },
    {
      patientId: d.patientId,
      chiefComplaint: d.chiefComplaint,
      history: d.history,
      examination: d.examination,
      diagnosis: d.diagnosis,
      advice: d.advice,
      followUpDate: d.followUpDate,
      consultationFee: d.consultationFee,
      paymentStatus: d.paymentStatus,
      paymentMethod: d.paymentMethod,
      notes: d.notes,
      prescription,
      vitals: {
        temperatureC: d.temperatureC,
        systolic: d.systolic,
        diastolic: d.diastolic,
        pulseBpm: d.pulseBpm,
        spo2: d.spo2,
        respiratoryRate: d.respiratoryRate,
        weightKg: d.weightKg,
        heightCm: d.heightCm,
        bloodSugar: d.bloodSugar,
      },
    },
  );

  revalidatePath("/visits");
  revalidatePath("/dashboard");
  revalidatePath(`/patients/${d.patientId}`);
  redirect(`/visits/${created.id}?created=1`);
}

async function visitContext() {
  const session = await requireSession();
  if (session.isMock) redirect("/dashboard");
  if (!session.clinicId) redirect("/onboarding");
  return { clinicId: session.clinicId, userId: session.userId };
}

export async function completeVisitAction(fd: FormData) {
  const ctx = await visitContext();
  const id = str(fd, "visitId");
  await setVisitStatus(ctx, id, "completed");
  revalidatePath(`/visits/${id}`);
  revalidatePath("/visits");
  revalidatePath("/dashboard");
  redirect(`/visits/${id}`);
}

export async function cancelVisitAction(fd: FormData) {
  const ctx = await visitContext();
  const id = str(fd, "visitId");
  await setVisitStatus(ctx, id, "cancelled");
  revalidatePath(`/visits/${id}`);
  revalidatePath("/visits");
  revalidatePath("/dashboard");
  redirect(`/visits/${id}`);
}

export async function markVisitPaidAction(fd: FormData) {
  const ctx = await visitContext();
  const id = str(fd, "visitId");
  const method = str(fd, "paymentMethod") || "cash";
  await recordPayment(ctx, id, method);
  revalidatePath(`/visits/${id}`);
  revalidatePath("/visits");
  revalidatePath("/dashboard");
  redirect(`/visits/${id}`);
}

export async function patientHistoryAction(patientId: string): Promise<VisitHistoryNote | null> {
  const ctx = await visitContext();
  if (!patientId) return null;
  return getVisitHistoryNote(ctx, patientId);
}
