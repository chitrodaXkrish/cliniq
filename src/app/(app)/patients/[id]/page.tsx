import Link from "@/components/nav-link";
import { notFound } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { Badge, Card, Field, PageHeader, formatAge, formatDate, titleCase } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getPatient } from "@/lib/patients";
import { getPatientVisits } from "@/lib/visits";
import { statusLabel, statusTone } from "@/components/visit-bits";

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-1 text-sm text-ink">{value || <span className="text-muted">Not recorded</span>}</dd>
    </div>
  );
}

export default async function PatientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const { created } = await searchParams;
  const patient = await getPatient({ clinicId: session.clinicId!, userId: session.userId }, id);
  if (!patient) notFound();
  const visits = await getPatientVisits(
    { clinicId: session.clinicId!, userId: session.userId },
    patient.id,
  );

  return (
    <>
      <div className="mb-4">
        <Link href="/patients" className="text-sm text-muted hover:text-ink">
          ← Back to patients
        </Link>
      </div>

      {created ? (
        <div className="mb-4 rounded-lg border border-teal/30 bg-teal-soft px-4 py-3 text-sm text-[#0f5f59]" role="status">
          Patient registered as <span className="font-semibold">{patient.patient_code}</span>. This ID stays
          with them for every future visit.
        </div>
      ) : null}

      <PageHeader
        title={patient.full_name}
        subtitle={[patient.patient_code, titleCase(patient.gender), formatAge(patient.date_of_birth)]
          .filter(Boolean)
          .join(" · ")}
        action={
          <Link href={`/visits/new?patientId=${patient.id}`} className="btn-cta">
            <ClipboardList size={16} /> Record a Visit
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-navy">Patient record</h2>
          <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <Info label="Mobile" value={patient.phone} />
            <Info label="Email" value={patient.email} />
            <Info label="Date of birth" value={formatDate(patient.date_of_birth)} />
            <Info label="Age" value={formatAge(patient.date_of_birth)} />
            <Info label="Blood group" value={patient.blood_group} />
            <Info label="Registered on" value={formatDate(patient.created_at)} />
            <Info label="Address" value={patient.address} />
          </dl>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-navy">Emergency contact</h2>
          <dl className="mt-4 space-y-4">
            <Info label="Name" value={patient.emergency_contact_name} />
            <Info label="Phone" value={patient.emergency_contact_phone} />
          </dl>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-navy">Medical notes</h2>
          <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <Info label="Allergies" value={patient.allergies} />
            <Info label="Chronic conditions" value={patient.chronic_conditions} />
            <Info label="Front-desk notes" value={patient.notes} />
          </dl>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-navy">Care timeline</h2>
            <Link
              href={`/visits/new?patientId=${patient.id}`}
              className="text-xs font-medium text-teal-ink hover:underline"
            >
              Record a Visit
            </Link>
          </div>
          <ol className="relative mt-4 border-l border-line pl-4">
            <li className="mb-4">
              <span className="absolute -left-[5px] mt-1 h-2 w-2 rounded-full bg-teal" />
              <p className="text-sm font-medium text-ink">Registered at this clinic</p>
              <p className="text-xs text-muted">{formatDate(patient.created_at)}</p>
            </li>
            {visits.map((v) => (
              <li key={v.id} className="mb-4">
                <span
                  className={`absolute -left-[5px] mt-1 h-2 w-2 rounded-full ${
                    v.status === "cancelled" ? "bg-red" : v.status === "completed" ? "bg-teal" : "bg-amber"
                  }`}
                />
                <Link href={`/visits/${v.id}`} className="group block">
                  <p className="text-sm font-medium text-ink group-hover:text-teal-ink">
                    Visit #{v.visit_number}
                  </p>
                  <p className="text-xs text-muted">{formatDate(v.visited_at)}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone={statusTone(v.status)}>{statusLabel(v.status)}</Badge>
                    <Badge tone={v.payment_status === "paid" ? "teal" : "neutral"}>
                      {v.payment_status === "paid" ? "Paid" : "Fee pending"}
                    </Badge>
                  </div>
                  {v.chief_complaint ? (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">
                      {v.chief_complaint}
                    </p>
                  ) : null}
                </Link>
              </li>
            ))}
          </ol>
          {visits.length === 0 ? (
            <p className="rounded-lg bg-canvas px-3 py-2.5 text-xs leading-relaxed text-muted">
              No consultations recorded yet. Record a visit to capture vitals, notes and the
              consultation fee.
            </p>
          ) : null}
        </Card>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/patients/new" className="btn-secondary">
          Register another patient
        </Link>
        <Link href="/patients" className="btn-ghost">
          Back to register
        </Link>
      </div>
    </>
  );
}
