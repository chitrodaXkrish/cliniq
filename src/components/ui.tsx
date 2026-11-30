import type { ReactNode } from "react";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("card", className)}>{children}</div>;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  trend,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  trend?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-medium text-muted">{label}</p>
        {icon ? (
          <span className="rounded-full bg-teal-soft p-1.5 text-teal-ink">{icon}</span>
        ) : null}
      </div>
      <div className="mt-3 flex items-end gap-2">
        <p className="tnum text-[30px] font-semibold leading-none tracking-tight text-ink">{value}</p>
        {trend ? (
          <span className="mb-0.5 rounded-full bg-teal-soft px-2 py-0.5 text-[11px] font-medium text-teal-ink">
            {trend}
          </span>
        ) : null}
      </div>
      {hint ? <p className="mt-2 text-xs text-muted">{hint}</p> : null}
    </Card>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && !error ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
      {error ? (
        <p className="mt-1 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Alert({
  tone = "info",
  children,
}: {
  tone?: "info" | "error" | "success" | "warning";
  children: ReactNode;
}) {
  const tones = {
    info: "border-teal/30 bg-teal-soft text-[#0f5f59]",
    error: "border-red-200 bg-red-50 text-red-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
  } as const;
  return (
    <div className={cx("rounded-lg border px-3.5 py-3 text-sm", tones[tone])} role="status">
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "teal" | "amber" | "red" | "dark" | "lime";
}) {
  const tones = {
    neutral: "bg-canvas text-ink/70",
    teal: "bg-[#e6efe6] text-[#2f5c3f]",
    amber: "bg-[#f7eeda] text-[#7a5314]",
    red: "bg-[#fbe7e7] text-[#8a2b2b]",
    dark: "bg-charcoal-deep text-white",
    lime: "bg-lime text-ink",
  } as const;
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-3 h-10 w-10 rounded-full border border-dashed border-line bg-canvas" />
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#c9d3e6] text-xs font-semibold text-[#3d4b61] ring-2 ring-white">
      {initials || "?"}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
  icon,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start gap-4 sm:flex-nowrap sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        {icon ? (
          <div className="hidden h-10 w-10 items-center justify-center rounded-full bg-white text-ink/70 shadow-tile sm:flex">
            {icon}
          </div>
        ) : null}
        <div>
          {eyebrow ? <p className="eyebrow mb-1">{eyebrow}</p> : null}
          <h1 className="text-[34px] font-bold leading-none tracking-[-0.035em] text-ink sm:text-[44px]">
            {title}
          </h1>
          {subtitle ? <p className="mt-2 max-w-2xl text-sm text-muted">{subtitle}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatAge(dob: string | null, now = new Date()) {
  if (!dob) return null;
  const birth = new Date(dob);
  let years = now.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) years -= 1;
  if (years >= 1) return `${years} yr`;
  const months = Math.max(
    0,
    (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth(),
  );
  return `${months} mo`;
}

export function titleCase(value: string | null | undefined) {
  if (!value) return "—";
  return value.charAt(0).toUpperCase() + value.slice(1);
}
