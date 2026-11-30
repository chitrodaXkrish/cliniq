import Link from "@/components/nav-link";
import { ClipboardList, Plus } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { listVisits, getVisitStats } from "@/lib/visits";
import { Badge, Card, EmptyState, PageHeader, formatDate, titleCase } from "@/components/ui";
import { statusTone, statusLabel } from "@/components/visit-bits";

export default async function VisitsPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string; status?: string }>;
}) {
  const session = await requireSession();
  const { scope, status } = await searchParams;
  const active = scope === "all" ? "all" : "today";
  const statusFilter =
    status === "in_consultation" || status === "completed" || status === "cancelled"
      ? status
      : undefined;
  const ctx = { clinicId: session.clinicId!, userId: session.userId };
  const [visits, stats] = await Promise.all([
    listVisits(ctx, { scope: active, status: statusFilter }),
    getVisitStats(ctx),
  ]);
  const query = (next: { scope?: "today" | "all"; status?: string }) => {
    const params = new URLSearchParams();
    const nextScope = next.scope ?? active;
    if (nextScope === "all") params.set("scope", "all");
    const nextStatus = next.status ?? statusFilter;
    if (nextStatus) params.set("status", nextStatus);
    const qs = params.toString();
    return qs ? `/visits?${qs}` : "/visits";
  };

  return (
    <>
      <PageHeader
        title="Visits"
        subtitle="Every consultation recorded against the patient's clinic record."
        action={
          <Link href="/visits/new" className="btn-cta">
            <Plus size={16} /> Record a Visit
          </Link>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-[12px] text-muted">Visits today</p>
          <p className="tnum mt-2 text-[26px] font-semibold leading-none text-ink">{stats.today}</p>
        </Card>
        <Card className="p-5">
          <p className="text-[12px] text-muted">Collected today</p>
          <p className="tnum mt-2 text-[26px] font-semibold leading-none text-ink">₹{Number(stats.revenueToday).toLocaleString("en-IN")}</p>
        </Card>
        <Card className="p-5">
          <p className="text-[12px] text-muted">Fees pending</p>
          <p className="tnum mt-2 text-[26px] font-semibold leading-none text-ink">{stats.pendingPayments}</p>
        </Card>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full bg-white p-1.5 shadow-tile">
          {[
            { key: "today", label: "Today", href: query({ scope: "today" }) },
            { key: "all", label: "All visits", href: query({ scope: "all" }) },
          ].map((tab) => (
            <Link
              key={tab.key}
              href={tab.href}
              className={
                active === tab.key
                  ? "rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-white"
                  : "rounded-full px-4 py-1.5 text-xs font-medium text-muted hover:text-ink"
              }
            >
              {tab.label}
            </Link>
          ))}
        </div>
        {[
          { key: undefined, label: "All statuses" },
          { key: "in_consultation", label: "In consultation" },
          { key: "completed", label: "Completed" },
          { key: "cancelled", label: "Cancelled" },
        ].map((f) => (
          <Link
            key={f.label}
            href={query({ status: f.key })}
            className={
              statusFilter === f.key
                ? "rounded-full bg-lime px-3.5 py-2 text-xs font-semibold text-ink"
                : "rounded-full bg-white/70 px-3.5 py-2 text-xs text-muted hover:text-ink"
            }
          >
            {f.label}
          </Link>
        ))}
      </div>

      <Card className="overflow-hidden">
        {visits.length === 0 ? (
          <EmptyState
            title={active === "today" ? "No visits recorded today" : "No visits yet"}
            body="Record a visit when a patient arrives; vitals, notes and the fee are stored together."
            action={
              <Link href="/visits/new" className="btn-secondary">
                <ClipboardList size={15} /> Record a visit
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {visits.map((v) => (
              <li key={v.id}>
                <Link href={`/visits/${v.id}`} className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-canvas">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {v.patient_name}
                      <span className="ml-2 font-mono text-[11px] font-normal text-muted">{v.patient_code}</span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      Visit #{v.visit_number} · {formatDate(v.visited_at)} · {v.chief_complaint ?? "No complaint recorded"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={statusTone(v.status)}>{statusLabel(v.status)}</Badge>
                    <Badge tone={v.payment_status === "paid" ? "teal" : "amber"}>
                      {v.payment_status === "paid" ? `₹${Number(v.consultation_fee)}` : "Unpaid"}
                    </Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="mt-3 text-xs text-muted">
        {visits.length} {visits.length === 1 ? "visit" : "visits"} · {titleCase(active)}
      </p>
    </>
  );
}
