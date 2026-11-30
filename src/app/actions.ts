"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { databaseProblem } from "@/lib/db";
import { withTenant, withUser } from "@/lib/tenant";
import {
  createSession,
  destroySession,
  ensureDemoDoctor,
  findUserByEmail,
  getSession,
  hashPassword,
  isDemoCredentials,
  listMemberships,
  requireSession,
  setSessionClinic,
  verifyPassword,
} from "@/lib/auth";
import {
  clinicSchema,
  loginSchema,
  patientSchema,
  registerSchema,
  staffSchema,
  zodErrors,
  type FieldErrors,
} from "@/lib/validation";
import { audit, createPatient, type NewPatient } from "@/lib/patients";

export type FormState = {
  errors: FieldErrors;
  message?: string;
  values?: Record<string, string>;
  duplicateHint?: {
    matches: { id: string; patient_code: string; full_name: string; phone: string | null }[];
    values: Record<string, string>;
  };
};

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

export async function registerAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = {
    fullName: str(fd, "fullName"),
    email: str(fd, "email"),
  };
  const parsed = registerSchema.safeParse({ ...values, password: str(fd, "password") });
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };

  const dbIssue = await databaseProblem();
  if (dbIssue) return { errors: { _: dbIssue }, values };

  const existing = await findUserByEmail(parsed.data.email);
  if (existing) {
    return { errors: { email: "An account with this email already exists" }, values };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const userId = randomUUID();
  const user = await withUser(userId, async (c) => {
    const res = await c.query<{ id: string }>(
      `insert into users (id, full_name, email, password_hash) values ($1,$2,$3,$4) returning id`,
      [userId, parsed.data.fullName, parsed.data.email, passwordHash],
    );
    return res.rows[0];
  });

  await createSession(user.id, null);
  redirect("/onboarding");
}

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = { email: str(fd, "email") };
  const parsed = loginSchema.safeParse({ ...values, password: str(fd, "password") });
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };

  const dbIssue = await databaseProblem();
  if (dbIssue) return { errors: { _: dbIssue }, values };

  // The published demo credentials always open the database-backed demo doctor,
  // so they land on the real dashboard and every record they create is saved.
  if (isDemoCredentials(parsed.data.email, parsed.data.password)) {
    const demo = await ensureDemoDoctor();
    await withUser(demo.userId, (c) =>
      c.query("delete from sessions where user_id = $1 and expires_at < now()", [demo.userId]),
    );
    await createSession(demo.userId, demo.clinicId);
    redirect("/dashboard");
  }

  const user = await findUserByEmail(parsed.data.email);
  const ok = user && user.is_active && (await verifyPassword(parsed.data.password, user.password_hash));
  if (!ok) {
    return { errors: { _: "Email or password is incorrect" }, values };
  }

  await withUser(user.id, (c) =>
    c.query("delete from sessions where user_id = $1 and expires_at < now()", [user.id]),
  );
  const memberships = await listMemberships(user.id);

  if (memberships.length === 0) {
    await createSession(user.id, null);
    redirect("/onboarding");
  }
  if (memberships.length === 1) {
    await createSession(user.id, memberships[0].clinic_id);
    redirect("/dashboard");
  }
  await createSession(user.id, null);
  redirect("/select-clinic");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function createClinicAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) redirect("/login");

  const raw = {
    name: str(fd, "name"),
    doctorDisplayName: str(fd, "doctorDisplayName"),
    qualifications: str(fd, "qualifications"),
    registrationNumber: str(fd, "registrationNumber"),
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    addressLine1: str(fd, "addressLine1"),
    city: str(fd, "city"),
    state: str(fd, "state"),
    pincode: str(fd, "pincode"),
    consultationFee: str(fd, "consultationFee") || "0",
    languages: str(fd, "languages"),
  };
  const parsed = clinicSchema.safeParse(raw);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: raw };
  const d = parsed.data;

  const clinicId = randomUUID();
  const languages = (d.languages ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  await withTenant({ clinicId, userId: session.userId }, async (c) => {
    await c.query(
      `insert into clinics
         (id, name, doctor_display_name, phone, email, address_line1, city, state, pincode,
          consultation_fee, languages, prescription_header, prescription_footer)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        clinicId,
        d.name,
        d.doctorDisplayName,
        d.phone,
        d.email || null,
        d.addressLine1,
        d.city,
        d.state,
        d.pincode,
        d.consultationFee,
        languages.length ? languages : ["English"],
        `${d.doctorDisplayName}\n${d.qualifications}\nReg. No. ${d.registrationNumber}`,
        "Get well soon. Please follow up as advised.",
      ],
    );
    await c.query(
      `insert into clinic_members (clinic_id, user_id, role, qualifications, registration_number)
       values ($1,$2,'doctor',$3,$4)`,
      [clinicId, session.userId, d.qualifications, d.registrationNumber],
    );
    await c.query(`insert into clinic_counters (clinic_id) values ($1)`, [clinicId]);
    await audit(c, { clinicId, userId: session.userId }, "clinic.created", "clinic", clinicId, {
      name: d.name,
    });
  });

  await setSessionClinic(session.userId, session.sessionId, clinicId);
  redirect("/dashboard");
}

export async function selectClinicAction(fd: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const clinicId = str(fd, "clinicId");
  const memberships = await listMemberships(session.userId);
  if (!memberships.some((m) => m.clinic_id === clinicId)) redirect("/select-clinic");
  await setSessionClinic(session.userId, session.sessionId, clinicId);
  redirect("/dashboard");
}

export async function createPatientAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const session = await requireSession();
  if (!session.clinicId) redirect("/onboarding");

  const values: Record<string, string> = {
    fullName: str(fd, "fullName"),
    phone: str(fd, "phone"),
    gender: str(fd, "gender"),
    dateOfBirth: str(fd, "dateOfBirth"),
    email: str(fd, "email"),
    address: str(fd, "address"),
    bloodGroup: str(fd, "bloodGroup"),
    allergies: str(fd, "allergies"),
    chronicConditions: str(fd, "chronicConditions"),
    emergencyContactName: str(fd, "emergencyContactName"),
    emergencyContactPhone: str(fd, "emergencyContactPhone"),
    notes: str(fd, "notes"),
  };
  const parsed = patientSchema.safeParse(values);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };

  const confirmed = str(fd, "confirmDuplicate") === "yes";
  const ctx = { clinicId: session.clinicId, userId: session.userId };

  if (!confirmed) {
    const { findDuplicates } = await import("@/lib/patients");
    const matches = await findDuplicates(ctx, parsed.data.phone, parsed.data.fullName);
    if (matches.length > 0) {
      return {
        errors: {},
        message: "A similar patient already exists at this clinic. Check the matches below.",
        duplicateHint: { matches, values },
      };
    }
  }

  const input: NewPatient = {
    fullName: parsed.data.fullName,
    phone: parsed.data.phone,
    gender: parsed.data.gender,
    dateOfBirth: parsed.data.dateOfBirth || undefined,
    email: parsed.data.email || undefined,
    address: parsed.data.address || undefined,
    bloodGroup: parsed.data.bloodGroup || undefined,
    allergies: parsed.data.allergies || undefined,
    chronicConditions: parsed.data.chronicConditions || undefined,
    emergencyContactName: parsed.data.emergencyContactName || undefined,
    emergencyContactPhone: parsed.data.emergencyContactPhone || undefined,
    notes: parsed.data.notes || undefined,
  };

  const created = await createPatient(ctx, input);
  revalidatePath("/patients");
  revalidatePath("/dashboard");
  redirect(`/patients/${created.id}?created=1`);
}

export async function addStaffAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const session = await requireSession();
  if (!session.clinicId) redirect("/onboarding");
  if (session.role !== "doctor") return { errors: { _: "Only the doctor can add staff" } };

  const values = { fullName: str(fd, "fullName"), email: str(fd, "email") };
  const parsed = staffSchema.safeParse({ ...values, password: str(fd, "password") });
  if (!parsed.success) return { errors: zodErrors(parsed.error), values };

  const ctx = { clinicId: session.clinicId, userId: session.userId };
  const passwordHash = await hashPassword(parsed.data.password);

  const existing = await findUserByEmail(parsed.data.email);
  let userId: string;
  if (existing) {
    const already = await withUser(existing.id, async (c) => {
      const res = await c.query(
        `select 1 from clinic_members where clinic_id = $1 and user_id = $2`,
        [ctx.clinicId, existing.id],
      );
      return res.rowCount! > 0;
    });
    if (already) return { errors: { email: "This person is already part of your clinic" }, values };
    userId = existing.id;
  } else {
    const id = randomUUID();
    const created = await withUser(id, async (c) => {
      const res = await c.query<{ id: string }>(
        `insert into users (id, full_name, email, password_hash) values ($1,$2,$3,$4) returning id`,
        [id, parsed.data.fullName, parsed.data.email, passwordHash],
      );
      return res.rows[0].id;
    });
    userId = created;
  }

  await withTenant(ctx, async (c) => {
    await c.query(
      `insert into clinic_members (clinic_id, user_id, role) values ($1,$2,'receptionist')`,
      [ctx.clinicId, userId],
    );
    await audit(c, ctx, "member.added", "clinic_member", userId, { role: "receptionist" });
  });

  revalidatePath("/staff");
  return { errors: {}, message: `Receptionist account created for ${parsed.data.email}` };
}

export async function updateClinicAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const session = await requireSession();
  if (!session.clinicId) redirect("/onboarding");
  if (session.role !== "doctor") return { errors: { _: "Only the doctor can edit clinic settings" } };

  const raw = {
    name: str(fd, "name"),
    doctorDisplayName: str(fd, "doctorDisplayName"),
    qualifications: str(fd, "qualifications"),
    registrationNumber: str(fd, "registrationNumber"),
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    addressLine1: str(fd, "addressLine1"),
    city: str(fd, "city"),
    state: str(fd, "state"),
    pincode: str(fd, "pincode"),
    consultationFee: str(fd, "consultationFee") || "0",
    languages: str(fd, "languages"),
  };
  const parsed = clinicSchema.safeParse(raw);
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: raw };
  const d = parsed.data;
  const ctx = { clinicId: session.clinicId, userId: session.userId };
  const languages = (d.languages ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  await withTenant(ctx, async (c) => {
    await c.query(
      `update clinics set name=$2, doctor_display_name=$3, phone=$4, email=$5, address_line1=$6,
              city=$7, state=$8, pincode=$9, consultation_fee=$10, languages=$11, updated_at=now()
        where id=$1`,
      [
        ctx.clinicId,
        d.name,
        d.doctorDisplayName,
        d.phone,
        d.email || null,
        d.addressLine1,
        d.city,
        d.state,
        d.pincode,
        d.consultationFee,
        languages.length ? languages : ["English"],
      ],
    );
    await c.query(
      `update clinic_members set qualifications=$3, registration_number=$4
        where clinic_id=$1 and user_id=$2`,
      [ctx.clinicId, ctx.userId, d.qualifications, d.registrationNumber],
    );
    await audit(c, ctx, "clinic.updated", "clinic", ctx.clinicId, {});
  });

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { errors: {}, message: "Clinic details saved" };
}
