import { ClipboardList, Users } from "lucide-react";

const metrics = [
  { label: "Visits today", value: "0" },
  { label: "Fees pending", value: "₹0" },
  { label: "Registered patients", value: "0" },
];

export default function MockDashboard() {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <h1 className="text-[36px] font-bold leading-none tracking-[-0.035em] text-ink sm:text-[46px]">
          Overview
        </h1>
        <span className="rounded-full bg-lime px-3 py-1 text-xs font-semibold text-ink">Mock account</span>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {metrics.map((metric) => (
          <section key={metric.label} className="card px-6 py-5">
            <p className="text-xs text-muted">{metric.label}</p>
            <p className="tnum mt-3 text-3xl font-semibold text-ink">{metric.value}</p>
          </section>
        ))}
      </div>

      <section className="card mt-5 px-6 py-8">
        <div className="mx-auto max-w-lg text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-teal-ink">
            <Users size={22} strokeWidth={1.8} />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-ink">Your demo workspace is ready</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            You are signed in as CLINIQ Admin. This mock account is independent of the database,
            so it works while Supabase is unavailable. No patient or visit data is stored here.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-canvas px-4 py-2 text-xs text-muted">
            <ClipboardList size={14} /> Demo data is read-only
          </div>
        </div>
      </section>
    </>
  );
}
