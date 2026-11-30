import Link from "@/components/nav-link";
import type { VisitHistoryNote } from "@/lib/visits";
import { statusLabel, statusTone } from "@/components/visit-bits";
import { Badge } from "@/components/ui";

function day(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function PastRecordsNote({
  note,
  loading,
}: {
  note: VisitHistoryNote | null;
  loading: boolean;
}) {
  return (
    <section
      aria-label="Patient past records"
      className="rounded-xl border border-amber/40 bg-amber/5 p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-navy">
          Past records
          {loading ? <span className="text-xs font-normal text-muted">loading…</span> : null}
        </h2>
        {note ? (
          <p className="text-xs text-muted">
            {note.totalVisits} {note.totalVisits === 1 ? "visit" : "visits"} · last {day(note.lastVisitAt)}
          </p>
        ) : null}
      </div>

      {!note ? (
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Pick a patient and their previous visits, diagnoses, allergies and notes appear here
          before you start writing.
        </p>
      ) : (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg bg-white px-3 py-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Allergies</p>
              <p className="mt-0.5 text-xs text-ink">{note.allergies?.trim() || "None recorded"}</p>
            </div>
            <div className="rounded-lg bg-white px-3 py-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Chronic conditions</p>
              <p className="mt-0.5 text-xs text-ink">{note.chronicConditions?.trim() || "None recorded"}</p>
            </div>
            <div className="rounded-lg bg-white px-3 py-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Past diagnoses</p>
              <p className="mt-0.5 text-xs text-ink">
                {note.pastDiagnoses.length === 0
                  ? "None recorded"
                  : note.pastDiagnoses.map((d) => d.diagnosis).join(", ")}
              </p>
            </div>
          </div>

          {note.medicalNotes?.trim() ? (
            <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs leading-relaxed text-ink">
              <span className="font-medium text-muted">Notes: </span>
              {note.medicalNotes}
            </p>
          ) : null}

          {note.recent.length > 0 ? (
            <ul className="mt-3 space-y-1.5">
              {note.recent.map((v) => (
                <li key={v.id} className="flex flex-wrap items-baseline gap-x-2 text-xs text-ink">
                  <span className="font-medium">{day(v.visitedAt)}</span>
                  <Badge tone={statusTone(v.status)}>{statusLabel(v.status)}</Badge>
                  <span className="text-muted">{v.complaint ?? "No complaint"}</span>
                  {v.diagnosis ? <span className="text-muted">→ {v.diagnosis}</span> : null}
                  <Link href={`/visits/${v.id}`} className="text-teal-ink hover:underline">
                    Visit #{v.visitNumber}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">First visit at this clinic — no history yet.</p>
          )}
        </>
      )}
    </section>
  );
}
