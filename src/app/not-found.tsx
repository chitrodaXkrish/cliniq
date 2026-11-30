import Link from "@/components/nav-link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-teal-ink">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-navy">Record not found</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        This page does not exist, or the record belongs to another clinic and is not visible
        here.
      </p>
      <Link href="/dashboard" className="btn-primary mt-6">
        Back to dashboard
      </Link>
    </div>
  );
}
