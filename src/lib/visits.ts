import { withTenant } from "./tenant";
import { audit } from "./patients";
export type VisitStatus = "in_consultation" | "completed" | "cancelled";
export type PaymentStatus = "pending" | "paid";

export type VisitSummary = {
  id: string;
  visit_number: number;
  status: VisitStatus;
  visited_at: string;
  chief_complaint: string | null;
  diagnosis: string | null;
  consultation_fee: string;
  payment_status: PaymentStatus;
  patient_id: string;
  patient_name: string;
  patient_code: string;
};

export type Vitals = {
  temperature_c: string | null;
  systolic: number | null;
  diastolic: number | null;
  pulse_bpm: number | null;
  spo2: number | null;
  respiratory_rate: number | null;
  weight_kg: string | null;
  height_cm: string | null;
  blood_sugar_mgdl: number | null;
};

export type VisitDetail = VisitSummary & {
  history: string | null;
  examination: string | null;
  advice: string | null;
  follow_up_date: string | null;
  payment_method: string | null;
  notes: string | null;
  doctor_id: string;
  doctor_name: string;
  patient_phone: string | null;
  patient_dob: string | null;
  patient_gender: string | null;
  created_at: string;
  vitals: Vitals | null;
  prescription: Prescription | null;
};

export type RxItem = {
  name: string;
  dose?: string | null;
  frequency?: string | null;
  duration?: string | null;
  instructions?: string | null;
};

export type Prescription = {
  items: RxItem[];
  instructions: string | null;
};

export type NewVisit = {
  patientId: string;
  chiefComplaint: string;
  history?: string;
  examination?: string;
  diagnosis?: string;
  advice?: string;
  followUpDate?: string;
  consultationFee: number;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  notes?: string;
  prescription?: Prescription;
  vitals: {
    temperatureC?: number;
    systolic?: number;
    diastolic?: number;
    pulseBpm?: number;
    spo2?: number;
    respiratoryRate?: number;
    weightKg?: number;
    heightCm?: number;
    bloodSugar?: number;
  };
};

export async function createVisit(
  ctx: { clinicId: string; userId: string },
  input: NewVisit,
): Promise<{ id: string; visitNumber: number }> {
  return withTenant(ctx, async (c) => {
    const patient = await c.query(`select id from patients where id = $1`, [input.patientId]);
    if (patient.rowCount === 0) throw new Error("Patient not found in this clinic");

    const seq = await c.query<{ last_visit_no: number }>(
      `insert into clinic_counters (clinic_id, last_visit_no) values ($1, 1)
       on conflict (clinic_id) do update
         set last_visit_no = clinic_counters.last_visit_no + 1
       returning last_visit_no`,
      [ctx.clinicId],
    );
    const visitNumber = seq.rows[0].last_visit_no;

    const visit = await c.query<{ id: string }>(
      `insert into visits
         (clinic_id, patient_id, doctor_id, visit_number, chief_complaint, history, examination,
          diagnosis, advice, follow_up_date, consultation_fee, payment_status, payment_method, notes)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       returning id`,
      [
        ctx.clinicId,
        input.patientId,
        ctx.userId,
        visitNumber,
        input.chiefComplaint,
        input.history || null,
        input.examination || null,
        input.diagnosis || null,
        input.advice || null,
        input.followUpDate || null,
        input.consultationFee,
        input.paymentStatus,
        input.paymentStatus === "paid" ? input.paymentMethod || null : null,
        input.notes || null,
      ],
    );

    const v = input.vitals;
    const hasVitals = Object.values(v).some((value) => value !== undefined && value !== null);
    if (hasVitals) {
      await c.query(
        `insert into visit_vitals
           (clinic_id, visit_id, temperature_c, systolic, diastolic, pulse_bpm, spo2,
            respiratory_rate, weight_kg, height_cm, blood_sugar_mgdl)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          ctx.clinicId,
          visit.rows[0].id,
          v.temperatureC ?? null,
          v.systolic ?? null,
          v.diastolic ?? null,
          v.pulseBpm ?? null,
          v.spo2 ?? null,
          v.respiratoryRate ?? null,
          v.weightKg ?? null,
          v.heightCm ?? null,
          v.bloodSugar ?? null,
        ],
      );
    }

    await audit(c, ctx, "visit.created", "visit", visit.rows[0].id, {
      visit_number: visitNumber,
      patient_id: input.patientId,
    });

    const rx = input.prescription;
    const rxItems = (rx?.items ?? []).filter((item) => item.name?.trim());
    if (rxItems.length > 0) {
      await c.query(
        `insert into prescriptions (clinic_id, visit_id, items, instructions)
         values ($1,$2,$3::jsonb,$4)`,
        [ctx.clinicId, visit.rows[0].id, JSON.stringify(rxItems), rx?.instructions?.trim() || null],
      );
    }

    return { id: visit.rows[0].id, visitNumber };
  });
}

const summaryColumns = `
  v.id, v.visit_number, v.status, v.visited_at, v.chief_complaint, v.diagnosis,
  v.consultation_fee, v.payment_status, v.patient_id,
  p.full_name as patient_name, p.patient_code
`;

export async function listVisits(
  ctx: { clinicId: string; userId: string },
  opts: { scope?: "today" | "all"; status?: VisitStatus; limit?: number } = {},
): Promise<VisitSummary[]> {
  const limit = Math.min(opts.limit ?? 50, 200);
  const todayOnly = (opts.scope ?? "today") === "today";
  const filters: string[] = [todayOnly ? "v.visited_at >= current_date" : "true"];
  const params: unknown[] = [];
  if (opts.status) {
    params.push(opts.status);
    filters.push(`v.status = $${params.length}::visit_status`);
  }
  params.push(limit);
  return withTenant(ctx, async (c) => {
    const res = await c.query(
      `select ${summaryColumns}
         from visits v
         join patients p on p.id = v.patient_id
        where ${filters.join(" and ")}
        order by v.visited_at desc
        limit $${params.length}`,
      params,
    );
    return res.rows;
  });
}

export async function getPatientVisits(
  ctx: { clinicId: string; userId: string },
  patientId: string,
): Promise<VisitSummary[]> {
  return withTenant(ctx, async (c) => {
    const res = await c.query(
      `select ${summaryColumns}
         from visits v
         join patients p on p.id = v.patient_id
        where v.patient_id = $1
        order by v.visited_at desc
        limit 50`,
      [patientId],
    );
    return res.rows;
  });
}

export async function getVisit(
  ctx: { clinicId: string; userId: string },
  id: string,
): Promise<VisitDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return withTenant(ctx, async (c) => {
    const res = await c.query(
      `select v.*, p.full_name as patient_name, p.patient_code, p.phone as patient_phone,
              p.date_of_birth as patient_dob, p.gender as patient_gender,
              u.full_name as doctor_name,
              row_to_json(vv) as vitals
         from visits v
         join patients p on p.id = v.patient_id
         join users u on u.id = v.doctor_id
         left join visit_vitals vv on vv.visit_id = v.id
        where v.id = $1`,
      [id],
    );
    const row = res.rows[0];
    if (!row) return null;
    const rx = await c.query<{ items: RxItem[]; instructions: string | null }>(
      `select items, instructions from prescriptions where visit_id = $1`,
      [id],
    );
    row.prescription = rx.rows[0] ? { items: rx.rows[0].items, instructions: rx.rows[0].instructions } : null;
    if (row.vitals) {
      const { id: _id, clinic_id: _c, visit_id: _v, recorded_at: _r, ...rest } = row.vitals;
      row.vitals = rest;
    }
    return row as VisitDetail;
  });
}

export async function setVisitStatus(
  ctx: { clinicId: string; userId: string },
  id: string,
  status: VisitStatus,
): Promise<boolean> {
  return withTenant(ctx, async (c) => {
    const res = await c.query(
      `update visits set status = $2, updated_at = now() where id = $1 returning id`,
      [id, status],
    );
    if (res.rowCount === 0) return false;
    await audit(c, ctx, `visit.${status}`, "visit", id, {});
    return true;
  });
}

export async function recordPayment(
  ctx: { clinicId: string; userId: string },
  id: string,
  method: string,
): Promise<boolean> {
  return withTenant(ctx, async (c) => {
    const res = await c.query(
      `update visits
          set payment_status = 'paid', payment_method = $2, updated_at = now()
        where id = $1
        returning id`,
      [id, method],
    );
    if (res.rowCount === 0) return false;
    await audit(c, ctx, "visit.paid", "visit", id, { method });
    return true;
  });
}

export type VisitStats = {
  today: number;
  thisMonth: number;
  pendingPayments: number;
  revenueToday: string;
};

export async function getVisitStats(ctx: {
  clinicId: string;
  userId: string;
}): Promise<VisitStats> {
  return withTenant(ctx, async (c) => {
    const res = await c.query(
      `select
         count(*) filter (where visited_at >= current_date)::int as today,
         count(*) filter (where visited_at >= date_trunc('month', now()))::int as month,
         count(*) filter (where payment_status = 'pending' and status <> 'cancelled')::int as pending,
         coalesce(sum(consultation_fee) filter (where payment_status = 'paid' and visited_at >= current_date), 0)::text as revenue
       from visits`,
    );
    const r = res.rows[0];
    return {
      today: r.today,
      thisMonth: r.month,
      pendingPayments: r.pending,
      revenueToday: r.revenue,
    };
  });
}

export function vitalsList(v: Vitals | null): { label: string; value: string }[] {
  if (!v) return [];
  const out: { label: string; value: string }[] = [];
  if (v.temperature_c) out.push({ label: "Temperature", value: `${Number(v.temperature_c)} °C` });
  if (v.systolic || v.diastolic)
    out.push({ label: "Blood pressure", value: `${v.systolic ?? "—"}/${v.diastolic ?? "—"} mmHg` });
  if (v.pulse_bpm) out.push({ label: "Pulse", value: `${v.pulse_bpm} bpm` });
  if (v.spo2) out.push({ label: "SpO₂", value: `${v.spo2}%` });
  if (v.respiratory_rate) out.push({ label: "Respiratory rate", value: `${v.respiratory_rate} /min` });
  if (v.weight_kg) out.push({ label: "Weight", value: `${Number(v.weight_kg)} kg` });
  if (v.height_cm) out.push({ label: "Height", value: `${Number(v.height_cm)} cm` });
  if (v.blood_sugar_mgdl) out.push({ label: "Blood sugar", value: `${v.blood_sugar_mgdl} mg/dL` });
  return out;
}

export function bmi(v: Vitals | null): string | null {
  if (!v?.weight_kg || !v?.height_cm) return null;
  const m = Number(v.height_cm) / 100;
  const value = Number(v.weight_kg) / (m * m);
  return Number.isFinite(value) ? value.toFixed(1) : null;
}

export type VisitHistoryNote = {
  patientId: string;
  patientName: string;
  patientCode: string;
  allergies: string | null;
  chronicConditions: string | null;
  medicalNotes: string | null;
  totalVisits: number;
  lastVisitAt: string | null;
  pastDiagnoses: { diagnosis: string; times: number; lastAt: string }[];
  recent: {
    id: string;
    visitNumber: number;
    visitedAt: string;
    status: VisitStatus;
    diagnosis: string | null;
    complaint: string | null;
  }[];
};

export async function getVisitHistoryNote(
  ctx: { clinicId: string; userId: string },
  patientId: string,
): Promise<VisitHistoryNote | null> {
  return withTenant(ctx, async (c) => {
    const p = await c.query<{
      id: string;
      full_name: string;
      patient_code: string;
      allergies: string | null;
      chronic_conditions: string | null;
      notes: string | null;
      total_visits: number;
      last_visit_at: string | null;
    }>(
      `select p.id, p.full_name, p.patient_code, p.allergies, p.chronic_conditions, p.notes,
              (select count(*) from visits v where v.patient_id = p.id)::int as total_visits,
              (select max(v.visited_at) from visits v where v.patient_id = p.id) as last_visit_at
         from patients p
        where p.id = $1`,
      [patientId],
    );
    const row = p.rows[0];
    if (!row) return null;

    const recent = await c.query<{
      id: string;
      visit_number: number;
      visited_at: string;
      status: VisitStatus;
      diagnosis: string | null;
      chief_complaint: string | null;
    }>(
      `select v.id, v.visit_number, v.visited_at, v.status, v.diagnosis, v.chief_complaint
         from visits v
        where v.patient_id = $1
        order by v.visited_at desc
        limit 3`,
      [patientId],
    );

    const dx = await c.query<{ diagnosis: string; times: number; last_at: string }>(
      `select btrim(v.diagnosis) as diagnosis, count(*)::int as times, max(v.visited_at) as last_at
         from visits v
        where v.patient_id = $1 and v.status <> 'cancelled'
          and v.diagnosis is not null and btrim(v.diagnosis) <> ''
        group by btrim(v.diagnosis)
        order by max(v.visited_at) desc
        limit 5`,
      [patientId],
    );

    return {
      patientId: row.id,
      patientName: row.full_name,
      patientCode: row.patient_code,
      allergies: row.allergies,
      chronicConditions: row.chronic_conditions,
      medicalNotes: row.notes,
      totalVisits: row.total_visits,
      lastVisitAt: row.last_visit_at,
      pastDiagnoses: dx.rows.map((r) => ({ diagnosis: r.diagnosis, times: r.times, lastAt: r.last_at })),
      recent: recent.rows.map((r) => ({
        id: r.id,
        visitNumber: r.visit_number,
        visitedAt: r.visited_at,
        status: r.status,
        diagnosis: r.diagnosis,
        complaint: r.chief_complaint,
      })),
    };
  });
}

export type VisitGlance = {
  week: { label: string; count: number; isToday: boolean }[];
  weekTotal: number;
  paidFees: string;
  pendingFees: string;
  paidCount: number;
  pendingCount: number;
  todayCounts: { inConsultation: number; completed: number; cancelled: number };
};

export async function getVisitGlance(ctx: {
  clinicId: string;
  userId: string;
}): Promise<VisitGlance> {
  return withTenant(ctx, async (c) => {
    const week = await c.query<{ day: string; count: number }>(
      `select to_char(d::date, 'YYYY-MM-DD') as day,
              (select count(*) from visits v
                where v.visited_at >= d and v.visited_at < d + interval '1 day')::int as count
         from generate_series(current_date - 6, current_date, interval '1 day') d
        order by d`,
    );
    const fees = await c.query<{
      paid: string;
      pending: string;
      paid_count: number;
      pending_count: number;
    }>(
      `select coalesce(sum(consultation_fee) filter (where payment_status = 'paid'), 0)::text as paid,
              coalesce(sum(consultation_fee) filter (where payment_status = 'pending' and status <> 'cancelled'), 0)::text as pending,
              count(*) filter (where payment_status = 'paid')::int as paid_count,
              count(*) filter (where payment_status = 'pending' and status <> 'cancelled')::int as pending_count
         from visits`,
    );

    const todayIso = week.rows[week.rows.length - 1]?.day;
    const days = week.rows.map((r) => {
      const [y, m, d] = r.day.split("-").map(Number);
      const date = new Date(y, m - 1, d);
      return {
        label: date.toLocaleDateString("en-IN", { weekday: "short" }),
        count: r.count,
        isToday: r.day === todayIso,
      };
    });

    const counts = await c.query<{ status: VisitStatus; n: number }>(
      `select status, count(*)::int as n
         from visits
        where visited_at >= current_date
        group by status`,
    );
    const byStatus = Object.fromEntries(counts.rows.map((r) => [r.status, r.n]));

    const f = fees.rows[0];
    return {
      week: days,
      weekTotal: days.reduce((sum, d) => sum + d.count, 0),
      paidFees: f.paid,
      pendingFees: f.pending,
      paidCount: f.paid_count,
      pendingCount: f.pending_count,
      todayCounts: {
        inConsultation: byStatus.in_consultation ?? 0,
        completed: byStatus.completed ?? 0,
        cancelled: byStatus.cancelled ?? 0,
      },
    };
  });
}

export type PrescriptionSheet = {
  visitId: string;
  visitNumber: number;
  visitedAt: string;
  doctorName: string;
  diagnosis: string | null;
  advice: string | null;
  followUpDate: string | null;
  patient: {
    name: string;
    code: string;
    phone: string | null;
    age: string | null;
    gender: string | null;
  };
  clinic: {
    name: string;
    doctor: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    header: string | null;
    footer: string | null;
  };
  items: RxItem[];
  instructions: string | null;
};

function ageFromDob(dob: string | null): string | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) years -= 1;
  if (years < 0) return null;
  return `${years} yrs`;
}

export async function getPrescriptionSheet(
  ctx: { clinicId: string; userId: string },
  visitId: string,
): Promise<PrescriptionSheet | null> {
  if (!/^[0-9a-f-]{36}$/i.test(visitId)) return null;
  return withTenant(ctx, async (c) => {
    const res = await c.query(
      `select v.id, v.visit_number, v.visited_at, v.diagnosis, v.advice, v.follow_up_date,
              p.full_name as patient_name, p.patient_code, p.phone as patient_phone,
              p.date_of_birth, p.gender,
              u.full_name as doctor_name,
              cl.name as clinic_name, cl.doctor_display_name, cl.phone as clinic_phone,
              cl.email as clinic_email, cl.address_line1, cl.address_line2, cl.city,
              cl.state, cl.pincode, cl.prescription_header, cl.prescription_footer,
              rx.items, rx.instructions
         from visits v
         join patients p on p.id = v.patient_id
         join users u on u.id = v.doctor_id
         join clinics cl on cl.id = v.clinic_id
         left join prescriptions rx on rx.visit_id = v.id
        where v.id = $1`,
      [visitId],
    );
    const row = res.rows[0];
    if (!row) return null;

    const address = [row.address_line1, row.address_line2, row.city, row.state, row.pincode]
      .filter(Boolean)
      .join(", ");

    return {
      visitId: row.id,
      visitNumber: row.visit_number,
      visitedAt: row.visited_at,
      doctorName: row.doctor_name,
      diagnosis: row.diagnosis,
      advice: row.advice,
      followUpDate: row.follow_up_date,
      patient: {
        name: row.patient_name,
        code: row.patient_code,
        phone: row.patient_phone,
        age: ageFromDob(row.date_of_birth),
        gender: row.gender,
      },
      clinic: {
        name: row.clinic_name,
        doctor: row.doctor_display_name,
        phone: row.clinic_phone,
        email: row.clinic_email,
        address: address || null,
        header: row.prescription_header,
        footer: row.prescription_footer,
      },
      items: (row.items ?? []) as RxItem[],
      instructions: row.instructions,
    };
  });
}
