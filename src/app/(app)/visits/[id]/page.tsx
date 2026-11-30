import Link from "@/components/nav-link";
import { notFound } from "next/navigation";
import { Download, Printer } from "lucide-react";
import { Badge, Card, PageHeader, formatAge, formatDate, titleCase } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { bmi, getVisit, vitalsList } from "@/lib/visits";
import { statusLabel, statusTone } from "@/components/visit-bits";
import {
  cancelVisitAction,
  completeVisitAction,
  markVisitPaidAction,
} from "@/app/visit-actions";

function Section({ title, value }: { title: string; value: string | null }) {
  return (
    <div>
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</h3>
      <p className="mt-1 whitespace-pre-line text-sm text-ink">
        {value || <span className="text-muted">Not recorded</span>}
      </p>
    </div>
  );
}

export default async function VisitPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const { created } = await searchParams;
  const visit = await getVisit({ clinicId: session.clinicId!, userId: session.userId }, id);
  if (!visit) notFound();

  const vitals = vitalsList(visit.vitals);
  const bmiValue = bmi(visit.vitals);
  const isDoctor = session.role === "doctor";

  return (
    <>
        <div className="mb-4">
          <Link href="/visits" className="text-sm text-muted hover:text-ink">
          ← Back to visits
        </Link>
      </div>

      {created ? (
        <div className="mb-4 rounded-lg border border-teal/30 bg-teal-soft px-4 py-3 text-sm text-[#0f5f59]" role="status">
          Visit #{visit.visit_number} saved to this patient&apos;s record.
        </div>
      ) : null}

      <PageHeader
        title={`${visit.patient_name}`}
        subtitle={`Visit #${visit.visit_number} · ${formatDate(visit.visited_at)} · ${visit.doctor_name}`}
        action={<Badge tone={statusTone(visit.status)}>{statusLabel(visit.status)}</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-navy">Visit summary</h2>
            <Link href={`/patients/${visit.patient_id}`} className="text-xs font-medium text-teal-ink hover:underline">
              Patient record →
            </Link>
          </div>
          <div className="mt-4 space-y-5">
            <Section title="Chief complaint" value={visit.chief_complaint} />
            <Section title="History" value={visit.history} />
            <Section title="Examination" value={visit.examination} />
            <Section title="Diagnosis" value={visit.diagnosis} />
            <Section title="Advice" value={visit.advice} />
            {visit.notes ? <Section title="Internal notes" value={visit.notes} /> : null}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-navy">Vitals</h2>
            {vitals.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No vitals recorded for this visit.</p>
            ) : (
              <dl className="mt-3 grid grid-cols-2 gap-3">
                {vitals.map((v) => (
                  <div key={v.label}>
                    <dt className="text-[11px] uppercase tracking-wider text-muted">{v.label}</dt>
                    <dd className="text-sm font-medium text-ink">{v.value}</dd>
                  </div>
                ))}
                {bmiValue ? (
                  <div>
                    <dt className="text-[11px] uppercase tracking-wider text-muted">BMI</dt>
                    <dd className="text-sm font-medium text-ink">{bmiValue}</dd>
                  </div>
                ) : null}
              </dl>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-navy">Patient</h2>
            <p className="mt-3 text-sm text-ink">
              {visit.patient_code} · {titleCase(visit.patient_gender)} · {formatAge(visit.patient_dob) ?? "Age not recorded"}
            </p>
            <p className="mt-1 text-sm text-muted">{visit.patient_phone ?? "No phone recorded"}</p>
            {visit.follow_up_date ? (
              <p className="mt-3 rounded-lg bg-canvas px-3 py-2 text-xs text-ink">
                Follow-up: <span className="font-medium">{formatDate(visit.follow_up_date)}</span>
              </p>
            ) : null}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-navy">Fee</h2>
            <div className="mt-3 flex items-baseline justify-between">
              <p className="text-2xl font-semibold text-navy">₹{Number(visit.consultation_fee).toLocaleString("en-IN")}</p>
              <Badge tone={visit.payment_status === "paid" ? "teal" : "amber"}>
                {visit.payment_status === "paid" ? `Paid · ${titleCase(visit.payment_method)}` : "Pending"}
              </Badge>
            </div>

            {visit.payment_status === "pending" && visit.status !== "cancelled" ? (
              <form action={markVisitPaidAction} className="mt-4 space-y-2">
                <input type="hidden" name="visitId" value={visit.id} />
                <select name="paymentMethod" className="input" defaultValue="cash" aria-label="Payment method">
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="bank">Bank transfer</option>
                  <option value="other">Other</option>
                </select>
                <button className="btn-secondary w-full">Mark as paid</button>
              </form>
            ) : null}
          </Card>
        </div>
      </div>

      {visit.prescription && visit.prescription.items.length > 0 ? (
        <Card className="mt-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-navy">Prescription</h2>
            <div className="flex flex-wrap gap-2">
              <Link href={`/print/visits/${visit.id}`} target="_blank" className="btn-secondary text-xs" rel="noopener">
                <Printer size={14} /> Print
              </Link>
              <a href={`/api/visits/${visit.id}/prescription`} className="btn-primary text-xs">
                <Download size={14} /> Download PDF
              </a>
            </div>
          </div>
          <ol className="mt-4 space-y-2.5">
            {visit.prescription.items.map((item, i) => (
              <li key={i} className="rounded-xl bg-canvas/70 px-3.5 py-2.5">
                <p className="text-sm font-medium text-ink">
                  {i + 1}. {item.name}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {[item.dose, item.frequency, item.duration].filter(Boolean).join(" · ") || "As directed"}
                  {item.instructions ? ` — ${item.instructions}` : ""}
                </p>
              </li>
            ))}
          </ol>
          {visit.prescription.instructions ? (
            <p className="mt-3 text-xs leading-relaxed text-muted">
              <span className="font-medium text-ink">Notes: </span>
              {visit.prescription.instructions}
            </p>
          ) : null}
        </Card>
      ) : null}

      {isDoctor && visit.status !== "completed" && visit.status !== "cancelled" ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <form action={completeVisitAction}>
            <input type="hidden" name="visitId" value={visit.id} />
            <button className="btn-primary">Complete visit</button>
          </form>
          <form action={cancelVisitAction}>
            <input type="hidden" name="visitId" value={visit.id} />
            <button className="btn-ghost">Cancel visit</button>
          </form>
        </div>
      ) : null}
    </>
  );
}
