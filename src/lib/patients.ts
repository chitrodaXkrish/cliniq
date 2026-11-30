import type { PoolClient } from "pg";
import { withTenant } from "./tenant";

export type PatientRow = {
  id: string;
  patient_code: string;
  full_name: string;
  phone: string | null;
  gender: string | null;
  date_of_birth: string | null;
  created_at: string;
};

export type PatientDetail = PatientRow & {
  email: string | null;
  address: string | null;
  blood_group: string | null;
  allergies: string | null;
  chronic_conditions: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  notes: string | null;
  updated_at: string;
};

export async function listPatients(
  ctx: { clinicId: string; userId: string },
  opts: { q?: string; limit?: number } = {},
): Promise<PatientRow[]> {
  const q = opts.q?.trim() ?? "";
  const limit = Math.min(opts.limit ?? 50, 200);
  return withTenant(ctx, async (c) => {
    if (q) {
      const res = await c.query(
        `select id, patient_code, full_name, phone, gender, date_of_birth, created_at
           from patients
          where full_name ilike $1 or phone ilike $1 or patient_code ilike $1
          order by created_at desc
          limit $2`,
        [`%${q}%`, limit],
      );
      return res.rows;
    }
    const res = await c.query(
      `select id, patient_code, full_name, phone, gender, date_of_birth, created_at
         from patients order by created_at desc limit $1`,
      [limit],
    );
    return res.rows;
  });
}

export async function getPatient(
  ctx: { clinicId: string; userId: string },
  id: string,
): Promise<PatientDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return withTenant(ctx, async (c) => {
    const res = await c.query(`select * from patients where id = $1`, [id]);
    return res.rows[0] ?? null;
  });
}

export async function findDuplicates(
  ctx: { clinicId: string; userId: string },
  phone: string,
  fullName: string,
): Promise<PatientRow[]> {
  return withTenant(ctx, async (c) => {
    const res = await c.query(
      `select id, patient_code, full_name, phone, gender, date_of_birth, created_at
         from patients
        where phone = $1 or lower(full_name) = lower($2)
        order by created_at desc limit 5`,
      [phone, fullName],
    );
    return res.rows;
  });
}

export type NewPatient = {
  fullName: string;
  phone: string;
  gender?: string;
  dateOfBirth?: string;
  email?: string;
  address?: string;
  bloodGroup?: string;
  allergies?: string;
  chronicConditions?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  notes?: string;
};

export async function createPatient(
  ctx: { clinicId: string; userId: string },
  input: NewPatient,
): Promise<{ id: string; patientCode: string }> {
  return withTenant(ctx, async (c) => {
    const seq = await c.query<{ last_patient_no: number }>(
      `insert into clinic_counters (clinic_id, last_patient_no) values ($1, 1)
       on conflict (clinic_id) do update
         set last_patient_no = clinic_counters.last_patient_no + 1
       returning last_patient_no`,
      [ctx.clinicId],
    );
    const patientCode = `P-${String(seq.rows[0].last_patient_no).padStart(4, "0")}`;
    const res = await c.query<{ id: string }>(
      `insert into patients
         (clinic_id, patient_code, full_name, phone, gender, date_of_birth, email, address,
          blood_group, allergies, chronic_conditions, emergency_contact_name,
          emergency_contact_phone, notes, created_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       returning id`,
      [
        ctx.clinicId,
        patientCode,
        input.fullName,
        input.phone,
        input.gender || null,
        input.dateOfBirth || null,
        input.email || null,
        input.address || null,
        input.bloodGroup || null,
        input.allergies || null,
        input.chronicConditions || null,
        input.emergencyContactName || null,
        input.emergencyContactPhone || null,
        input.notes || null,
        ctx.userId,
      ],
    );
    await audit(c, ctx, "patient.created", "patient", res.rows[0].id, {
      patient_code: patientCode,
    });
    return { id: res.rows[0].id, patientCode };
  });
}

export async function audit(
  c: PoolClient,
  ctx: { clinicId: string; userId: string },
  action: string,
  entity: string,
  entityId: string | null,
  meta: Record<string, unknown> = {},
) {
  await c.query(
    `insert into audit_logs (clinic_id, user_id, action, entity, entity_id, meta)
     values ($1,$2,$3,$4,$5,$6)`,
    [ctx.clinicId, ctx.userId, action, entity, entityId, JSON.stringify(meta)],
  );
}

export type ClinicStats = {
  totalPatients: number;
  newThisMonth: number;
  addedToday: number;
  recent: PatientRow[];
};

export async function getClinicStats(ctx: {
  clinicId: string;
  userId: string;
}): Promise<ClinicStats> {
  return withTenant(ctx, async (c) => {
    const totals = await c.query(
      `select count(*)::int as total,
              count(*) filter (where created_at >= date_trunc('month', now()))::int as new_month,
              count(*) filter (where created_at >= current_date)::int as today
         from patients`,
    );
    const recent = await c.query(
      `select id, patient_code, full_name, phone, gender, date_of_birth, created_at
         from patients order by created_at desc limit 6`,
    );
    return {
      totalPatients: totals.rows[0].total,
      newThisMonth: totals.rows[0].new_month,
      addedToday: totals.rows[0].today,
      recent: recent.rows,
    };
  });
}
