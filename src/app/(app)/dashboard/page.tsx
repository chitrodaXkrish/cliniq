import Link from "@/components/nav-link";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  ClipboardList,
  Plus,
  Search,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { requireSession } from "@/lib/auth";
import { getClinicStats } from "@/lib/patients";
import { getVisitGlance, getVisitStats, listVisits } from "@/lib/visits";
import { statusLabel } from "@/components/visit-bits";
import { formatDate, titleCase } from "@/components/ui";
import MockDashboard from "@/components/mock-dashboard";

function rupees(value: string | number) {
  const n = Number(value);
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

const avatarTones = [
  "bg-[#c9d3e6] text-[#3d4b61]",
  "bg-[#e7c9a8] text-[#6b4a28]",
  "bg-[#d9c7e8] text-[#4e3a63]",
  "bg-[#bfdccb] text-[#2f5545]",
  "bg-[#e8c4c9] text-[#63363c]",
  "bg-[#c7d8e8] text-[#31495e]",
];

function Initials({ name, tone = 0, size = "h-8 w-8" }: { name: string; tone?: number; size?: string }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      className={`flex ${size} shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ring-2 ring-white ${avatarTones[tone % avatarTones.length]}`}
    >
      {initials || "?"}
    </span>
  );
}

export default async function DashboardPage() {
  const session = await requireSession();
  if (session.isMock) return <MockDashboard />;
  const ctx = { clinicId: session.clinicId!, userId: session.userId };
  const [stats, visitStats, glance, todayVisits] = await Promise.all([
    getClinicStats(ctx),
    getVisitStats(ctx),
    getVisitGlance(ctx),
    listVisits(ctx, { scope: "today", limit: 5 }),
  ]);
  const isDoctor = session.role === "doctor";

  const maxDay = Math.max(1, ...glance.week.map((d) => d.count));
  const selected = todayVisits[0];
  const todayTotal =
    glance.todayCounts.inConsultation + glance.todayCounts.completed + glance.todayCounts.cancelled;
  const paid = Number(glance.paidFees);
  const pending = Number(glance.pendingFees);
  const due = selected ? Number(selected.consultation_fee) - (selected.payment_status === "paid" ? Number(selected.consultation_fee) : 0) : 0;
  const visitAvatars = todayVisits.length > 0 ? todayVisits : [];

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Link href="/dashboard" className="icon-btn h-10 w-10" aria-label="Overview">
          <ArrowLeft size={18} strokeWidth={1.8} />
        </Link>
        <h1 className="text-[36px] font-bold leading-none tracking-[-0.035em] text-ink sm:text-[46px]">
          Overview
        </h1>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" className="icon-btn h-10 w-10" aria-label="Column settings">
            <SlidersHorizontal size={17} strokeWidth={1.8} />
          </button>
          <Link href="/visits/new" className="btn-cta">
            <Plus size={16} strokeWidth={2.2} /> Record a Visit
          </Link>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section className="card px-6 py-6">
          <div className="grid grid-cols-3 gap-4 sm:gap-6">
            <div>
              <p className="text-[12px] text-muted">Visits today</p>
              <p className="tnum mt-2 text-[26px] font-semibold leading-none text-ink sm:text-[30px]">
                <span className="mr-0.5 align-top text-[15px] font-normal text-muted">#</span>
                {visitStats.today}
              </p>
            </div>
            <div className="border-l border-line/80 pl-4 sm:pl-6">
              <p className="text-[12px] text-muted">Fees pending</p>
              <p className="tnum mt-2 text-[26px] font-semibold leading-none text-ink sm:text-[30px]">
                <span className="mr-0.5 align-top text-[15px] font-normal text-muted">₹</span>
                {pending.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="border-l border-line/80 pl-4 sm:pl-6">
              <p className="text-[12px] text-muted">Registered patients</p>
              <p className="tnum mt-2 text-[26px] font-semibold leading-none text-ink sm:text-[30px]">
                {stats.totalPatients}
                <span className="ml-1.5 text-[13px] font-normal text-muted">total</span>
              </p>
            </div>
          </div>

          <div className="mt-7">
            <div className="flex justify-between text-[11px] text-muted">
              {glance.week.map((d) => (
                <span key={d.label} className={d.isToday ? "font-semibold text-ink" : ""}>
                  {d.label}
                </span>
              ))}
            </div>
            <div className="relative mt-2 h-2">
              <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-[#eef1f6]" />
              {glance.week.map((d, i) => {
                const width = 28 / glance.week.length;
                const left = 36 + i * ((100 - 72) / (glance.week.length - 1));
                return (
                  <span
                    key={d.label}
                    className={`absolute top-1/2 h-2 -translate-y-1/2 rounded-full ${
                      d.count > 0 ? "bg-lime" : "bg-[#dfe4ed]"
                    }`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                  />
                );
              })}
              <span
                className="absolute -top-1 h-4 w-4 rounded-full border-[3px] border-white bg-lime shadow-tile"
                style={{ left: "calc(100% - 22px)" }}
              />
            </div>
            <div className="mt-5 flex items-center">
              <div className="flex -space-x-2">
                {visitAvatars.map((v, i) => (
                  <Initials key={v.id} name={v.patient_name} tone={i} />
                ))}
                {visitAvatars.length === 0 ? (
                  <span className="text-xs text-muted">No visits yet today</span>
                ) : null}
              </div>
              {glance.weekTotal > 0 ? (
                <span className="ml-auto text-[11px] text-muted">{glance.weekTotal} visits this week</span>
              ) : null}
            </div>
          </div>
        </section>

        <section className="card flex flex-col px-6 py-6">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[12px] text-muted">Collected in fees</p>
            <Link href="/visits?scope=all" className="icon-btn h-8 w-8" aria-label="Open visits">
              <ArrowUpRight size={15} strokeWidth={1.9} />
            </Link>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <p className="tnum text-[30px] font-semibold leading-none text-ink">
              <span className="mr-0.5 align-top text-[16px] font-normal text-muted">₹</span>
              {paid.toLocaleString("en-IN")}
            </p>
            <span className="rounded-full bg-white px-3 py-1 text-[11px] text-ink/70 shadow-tile">
              {glance.paidCount} paid
            </span>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-canvas px-3 py-3">
              <p className="tnum text-sm font-semibold text-ink">{todayTotal}</p>
              <p className="mt-6 text-[11px] text-muted">Today</p>
            </div>
            <div className="rounded-2xl bg-lime px-3 py-3">
              <p className="tnum text-sm font-semibold text-ink">{glance.todayCounts.inConsultation}</p>
              <p className="mt-6 text-[11px] font-medium text-ink/80">In consultation</p>
            </div>
            <div className="rounded-2xl bg-canvas px-3 py-3">
              <p className="tnum text-sm font-semibold text-ink">{stats.addedToday}</p>
              <p className="mt-6 text-[11px] text-muted">New patients</p>
            </div>
          </div>

          <div className="mt-auto flex justify-end pt-6">
            <Link href="/visits" className="btn bg-charcoal-deep text-white hover:bg-charcoal">
              Open visits
            </Link>
          </div>
        </section>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-2 px-1 text-[13px] font-medium text-ink">
          Active filters
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-charcoal-deep text-[10px] font-semibold text-white">
            3
          </span>
        </span>
        <Link href="/patients" className="chip">
          All patients <ChevronRight size={13} className="rotate-90 text-muted" />
        </Link>
        <Link href="/visits" className="chip-muted">
          All statuses <ChevronRight size={13} className="rotate-90" />
        </Link>
        <span className="chip-muted">Today</span>
        <Link href="/patients" className="chip-muted">
          <Search size={13} /> Find patient
        </Link>
        <Link href="/visits?scope=all" className="chip-muted">
          All visits <ClipboardList size={13} />
        </Link>
        <Link href="/patients/new" className="chip-muted sm:ml-auto">
          <Users size={13} /> Register patient
        </Link>
      </div>

      <section className="relative mt-7">
        <div className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-[#eef1f6] p-1.5 shadow-tile">
          <div className="flex items-center gap-1">
            <span className="rounded-full bg-white px-4 py-1.5 text-[12px] font-medium text-ink shadow-tile">
              All visits <span className="ml-1 text-muted">{todayTotal}</span>
            </span>
            <Link
              href="/visits?status=in_consultation"
              className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] text-ink/70 hover:bg-white/70"
            >
              In consultation <span className="font-semibold">{glance.todayCounts.inConsultation}</span>
            </Link>
            <Link
              href="/visits?status=completed"
              className="flex items-center gap-1.5 rounded-full bg-lime px-4 py-1.5 text-[12px] font-semibold text-ink"
            >
              Completed <span className="rounded-full bg-white px-1.5 text-[10px]">{glance.todayCounts.completed}</span>
            </Link>
          </div>
        </div>

        <div className="rounded-[30px] bg-charcoal p-3 pt-8 sm:p-4 sm:pt-9">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <div>
              <div className="flex items-center justify-between px-2 pb-2">
                <h2 className="text-[13px] text-white/65">Today&rsquo;s visits</h2>
                <Link href="/visits" className="text-[11px] text-white/45 hover:text-white/80">
                  View all
                </Link>
              </div>
              {todayVisits.length === 0 ? (
                <div className="rounded-2xl bg-white/5 px-4 py-6 text-center">
                  <p className="text-sm text-white/80">No visits recorded today</p>
                  <p className="mt-1 text-xs text-white/50">Record a visit to capture vitals, notes and the fee.</p>
                  <Link href="/visits/new" className="btn-cta mt-4">
                    <Plus size={15} /> Record a Visit
                  </Link>
                </div>
              ) : (
                <ul className="space-y-1">
                  {todayVisits.map((v, i) => {
                    const isSel = i === 0;
                    return (
                      <li key={v.id}>
                        <Link
                          href={`/visits/${v.id}`}
                          className={`flex items-center gap-3 rounded-full py-2 pl-2 pr-3 transition-colors ${
                            isSel
                              ? "bg-periwinkle text-ink"
                              : "bg-white/[0.05] text-white hover:bg-white/[0.1]"
                          }`}
                        >
                          <Initials name={v.patient_name} tone={i} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-semibold"># {v.visit_number}</p>
                            <p
                              className={`truncate text-[11px] ${isSel ? "text-ink/70" : "text-white/50"}`}
                            >
                              {formatDate(v.visited_at)}
                            </p>
                          </div>
                          <span
                            className={`hidden rounded-full px-3 py-1 text-[10px] sm:inline-block ${
                              isSel
                                ? "bg-white text-ink"
                                : "border border-white/20 text-white/60"
                            }`}
                          >
                            {statusLabel(v.status)}
                          </span>
                          <span className="tnum w-[72px] text-right text-[12px] font-semibold">
                            {rupees(v.consultation_fee)}
                          </span>
                          <ChevronRight size={13} className={isSel ? "text-ink/50" : "text-white/40"} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {selected ? (
              <div className="rounded-[24px] bg-steel p-5 text-white">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[11px] text-white/70">Visit details</p>
                  <p className="text-[11px] text-white/70">Patient</p>
                </div>

                <div className="mt-2 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <p className="tnum text-[28px] font-semibold leading-none"># {selected.visit_number}</p>
                    <span className="rounded-full bg-white/20 px-3 py-1 text-[10px]">
                      {statusLabel(selected.status)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Initials name={selected.patient_name} tone={0} />
                    <div className="text-right">
                      <p className="text-[12px] font-medium leading-tight">{selected.patient_name}</p>
                      <p className="text-[10px] text-white/60">{selected.patient_code}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-2xl bg-steel-light/60 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="tnum text-[15px] font-semibold">{rupees(selected.consultation_fee)}</p>
                      <ArrowUpRight size={13} className="text-white/60" />
                    </div>
                    <p className="mt-6 text-[10px] text-white/70">Consultation fee</p>
                  </div>
                  <div className="rounded-2xl bg-steel-light/60 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[15px] font-semibold">
                        {selected.payment_status === "paid" ? "Paid" : "Pending"}
                      </p>
                      <ArrowUpRight size={13} className="text-white/60" />
                    </div>
                    <p className="mt-6 text-[10px] text-white/70">Payment</p>
                  </div>
                  <div className="rounded-2xl bg-steel-light/60 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-1 text-[15px] font-semibold">
                        {selected.chief_complaint ?? "—"}
                      </p>
                      <ArrowUpRight size={13} className="text-white/60" />
                    </div>
                    <p className="mt-6 text-[10px] text-white/70">Chief complaint</p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                  <div className="flex flex-wrap gap-8">
                    <div>
                      <p className="text-[10px] text-white/60">Fee</p>
                      <p className="tnum mt-1 text-[15px] font-semibold">{rupees(selected.consultation_fee)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-white/60">Paid</p>
                      <p className="tnum mt-1 text-[15px] font-semibold">
                        {selected.payment_status === "paid" ? rupees(selected.consultation_fee) : "₹0"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-white/60">Due</p>
                      <p className="tnum mt-1 text-[15px] font-semibold">{rupees(due)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link href={`/patients/${selected.patient_id}`} className="icon-btn h-8 w-8 bg-white/15 text-white">
                      <Users size={14} />
                    </Link>
                    <Link href={`/visits/${selected.id}`} className="btn-lime">
                      Open visit
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center rounded-[24px] bg-steel/60 p-6 text-sm text-white/70">
                Select a visit to see its details
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-muted">
        <span>
          {isDoctor ? "Doctor view" : "Front desk view"} · {stats.recent.length > 0 ? `last patient ${titleCase(stats.recent[0].full_name)}` : "no patients yet"}
        </span>
      </div>
    </>
  );
}
