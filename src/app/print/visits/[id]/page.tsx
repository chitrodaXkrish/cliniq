import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { getPrescriptionSheet } from "@/lib/visits";
import PrintButton from "./print-button";

function fmtDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function PrescriptionPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const sheet = await getPrescriptionSheet(
    { clinicId: session.clinicId!, userId: session.userId },
    id,
  );
  if (!sheet) notFound();

  return (
    <div className="min-h-screen bg-[#e8ecf3] py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] items-center justify-between gap-3 px-4 no-print">
        <a href={`/visits/${sheet.visitId}`} className="text-sm text-muted hover:text-ink">
          ← Back to visit
        </a>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[210mm] bg-white px-8 py-10 shadow-card print:max-w-none print:px-0 print:py-0 print:shadow-none">
        <header className="border-b-2 border-ink pb-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-[22px] font-bold uppercase tracking-tight text-ink">
                {sheet.clinic.name}
              </h1>
              {sheet.clinic.doctor ? (
                <p className="mt-1 text-sm font-medium text-ink">{sheet.clinic.doctor}</p>
              ) : null}
              <p className="mt-0.5 text-[12px] text-muted">
                {[sheet.clinic.address, sheet.clinic.phone, sheet.clinic.email]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <div className="text-right text-[12px] text-muted">
              <p className="font-medium text-ink">{fmtDate(sheet.visitedAt)}</p>
              <p>Visit #{sheet.visitNumber}</p>
            </div>
          </div>
          {sheet.clinic.header ? (
            <p className="mt-2 text-[11px] italic text-muted">{sheet.clinic.header}</p>
          ) : null}
        </header>

        <section className="mt-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
          <div>
            <p className="text-[16px] font-semibold text-ink">{sheet.patient.name}</p>
            <p className="text-[12px] text-muted">
              {[sheet.patient.age, sheet.patient.gender, sheet.patient.code, sheet.patient.phone]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <p className="text-[12px] text-muted">Consulted: {sheet.doctorName}</p>
        </section>

        <div className="mt-5 flex items-start gap-3">
          <span className="text-[30px] font-semibold leading-none text-ink" aria-hidden>
            ℞
          </span>
          <div className="min-w-0 flex-1">
            {sheet.diagnosis ? (
              <p className="mb-3 text-[12px] text-muted">
                <span className="font-medium text-ink">Diagnosis: </span>
                {sheet.diagnosis}
              </p>
            ) : null}

            {sheet.items.length > 0 ? (
              <table className="w-full border-collapse text-[12px]">
                <thead>
                  <tr className="border-b border-line text-left text-[10px] uppercase tracking-wider text-muted">
                    <th className="w-8 py-2">#</th>
                    <th className="py-2">Medicine</th>
                    <th className="py-2">Dose</th>
                    <th className="py-2">Frequency</th>
                    <th className="py-2">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {sheet.items.map((item, i) => (
                    <tr key={i} className="border-b border-line/60 align-top">
                      <td className="py-2 text-muted">{i + 1}</td>
                      <td className="py-2 font-medium text-ink">{item.name}</td>
                      <td className="py-2 text-ink/80">{item.dose ?? "—"}</td>
                      <td className="py-2 text-ink/80">{item.frequency ?? "—"}</td>
                      <td className="py-2 text-ink/80">{item.duration ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-[12px] text-muted">No medicines were prescribed.</p>
            )}

            {sheet.instructions ? (
              <p className="mt-4 text-[12px] leading-relaxed text-ink/80">
                <span className="font-medium text-ink">Advice: </span>
                {sheet.instructions}
              </p>
            ) : null}
            {sheet.advice ? (
              <p className="mt-1 text-[12px] leading-relaxed text-ink/80">
                <span className="font-medium text-ink">General advice: </span>
                {sheet.advice}
              </p>
            ) : null}
            {sheet.followUpDate ? (
              <p className="mt-3 text-[12px] text-ink">
                <span className="font-medium">Follow-up: </span>
                {fmtDate(sheet.followUpDate)}
              </p>
            ) : null}
          </div>
        </div>

        <footer className="mt-12 flex items-end justify-between gap-6 border-t border-line pt-4">
          <p className="text-[10px] leading-relaxed text-muted">
            {sheet.clinic.footer ??
              "This prescription is issued for the named patient only. Do not self-medicate."}
          </p>
          <div className="text-right">
            <div className="mb-1 h-10 w-40 border-b border-ink/40" />
            <p className="text-[11px] font-medium text-ink">{sheet.doctorName}</p>
            <p className="text-[10px] text-muted">{sheet.clinic.name}</p>
          </div>
        </footer>
      </article>
    </div>
  );
}
