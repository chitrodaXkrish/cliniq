import Link from "@/components/nav-link";
import { Search, UserPlus, Users } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { listPatients } from "@/lib/patients";
import { Card, EmptyState, PageHeader, formatDate, formatAge, titleCase } from "@/components/ui";

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await requireSession();
  const { q } = await searchParams;
  const ctx = { clinicId: session.clinicId!, userId: session.userId };
  const patients = await listPatients(ctx, { q });

  return (
    <>
      <PageHeader
        title="Patients"
        subtitle="Search by name, mobile number or clinic patient ID."
        action={
          <Link href="/patients/new" className="btn-primary">
            <UserPlus size={16} /> Register patient
          </Link>
        }
      />

      <Card className="mb-4 p-3">
        <form action="/patients" className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q ?? ""}
              className="input pl-9"
              placeholder="e.g. Meera, 98400…, P-0001"
              aria-label="Search patients"
            />
          </div>
          <button className="btn-secondary sm:w-32">Search</button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        {patients.length === 0 ? (
          <EmptyState
            title={q ? `No patients match “${q}”` : "The clinic register is empty"}
            body={
              q
                ? "Try a shorter search, or register this patient as new."
                : "Register the first patient to create a lifelong clinic record."
            }
            action={
              <Link href="/patients/new" className="btn-secondary">
                {q ? "Register as new patient" : "Register a patient"}
              </Link>
            }
          />
        ) : (
          <>
            <div className="hidden border-b border-line sm:block">
              <table className="w-full">
                <thead className="bg-canvas/60">
                  <tr>
                    <th className="th">Patient</th>
                    <th className="th">ID</th>
                    <th className="th">Contact</th>
                    <th className="th">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {patients.map((p) => (
                    <tr key={p.id} className="hover:bg-canvas/60">
                      <td className="td">
                        <Link href={`/patients/${p.id}`} className="font-medium text-ink hover:text-teal-ink">
                          {p.full_name}
                        </Link>
                        <p className="text-xs text-muted">
                          {[titleCase(p.gender), formatAge(p.date_of_birth)].filter(Boolean).join(" · ") || "No demographics yet"}
                        </p>
                      </td>
                      <td className="td font-mono text-xs text-muted">{p.patient_code}</td>
                      <td className="td">{p.phone ?? "—"}</td>
                      <td className="td text-muted">{formatDate(p.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line sm:hidden">
              {patients.map((p) => (
                <li key={p.id}>
                  <Link href={`/patients/${p.id}`} className="block px-4 py-3.5 active:bg-canvas">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-medium text-ink">{p.full_name}</p>
                      <span className="shrink-0 font-mono text-[11px] text-muted">{p.patient_code}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {p.phone ?? "No phone"} · {formatDate(p.created_at)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
        <Users size={13} /> {patients.length} {patients.length === 1 ? "record" : "records"} shown
        {q ? ` for “${q}”` : ""}
      </p>
    </>
  );
}
