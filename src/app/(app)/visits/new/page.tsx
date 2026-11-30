import Link from "@/components/nav-link";
import { requireSession } from "@/lib/auth";
import { withTenant } from "@/lib/tenant";
import { getVisitHistoryNote } from "@/lib/visits";
import { PageHeader } from "@/components/ui";
import NewVisitForm from "./new-visit-form";

export default async function NewVisitPage({
  searchParams,
}: {
  searchParams: Promise<{ patientId?: string }>;
}) {
  const session = await requireSession();
  const { patientId } = await searchParams;

  const data = await withTenant(
    { clinicId: session.clinicId!, userId: session.userId },
    async (c) => {
      const patients = await c.query<{ id: string; label: string }>(
        `select id, full_name || ' · ' || patient_code as label
           from patients order by created_at desc limit 200`,
      );
      const clinic = await c.query<{ consultation_fee: string }>(
        `select consultation_fee from clinics where id = $1`,
        [session.clinicId],
      );
      const pre = patientId
        ? await c.query<{ id: string }>(`select id from patients where id = $1`, [patientId])
        : null;
      return {
        patients: patients.rows,
        fee: String(Number(clinic.rows[0]?.consultation_fee ?? 0)),
        validPatient: pre ? pre.rows[0]?.id : undefined,
      };
    },
  );

  const initialHistory = data.validPatient
    ? await getVisitHistoryNote(
        { clinicId: session.clinicId!, userId: session.userId },
        data.validPatient,
      )
    : null;

  return (
    <>
      <div className="mb-4">
        <Link href="/visits" className="text-sm text-muted hover:text-ink">
          ← Back to visits
        </Link>
      </div>
      <PageHeader
        title="Record a visit"
        subtitle="One record per consultation: vitals, notes, diagnosis, advice and fee."
      />
      {data.patients.length === 0 ? (
        <div className="card p-6 text-sm text-muted">
          No patients yet.{" "}
          <Link href="/patients/new" className="font-medium text-teal-ink underline">
            Register the first patient
          </Link>{" "}
          before recording a visit.
        </div>
      ) : (
        <NewVisitForm
          patients={data.patients}
          defaultPatientId={data.validPatient}
          defaultFee={data.fee}
          initialHistory={initialHistory}
        />
      )}
    </>
  );
}
