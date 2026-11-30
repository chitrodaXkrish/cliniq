import Link from "@/components/nav-link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="flex flex-col justify-between bg-navy px-8 py-8 text-white lg:w-[44%] lg:px-14 lg:py-12">
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal text-sm font-bold">
              C
            </span>
            <span className="text-lg font-semibold tracking-tight">CLINIQ</span>
          </Link>
          <h1 className="mt-10 max-w-md text-3xl font-semibold leading-tight lg:mt-16 lg:text-4xl">
            The operating system for independent clinics.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
            Replace the paper register, the prescription pad and the appointment book with one
            calm, fast workspace built for a single-doctor OPD.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/80">
            {[
              "Patient records with a lifelong clinic ID",
              "Receptionist and doctor views, separated by role",
              "Your data isolated to your clinic, enforced in the database",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-10 text-xs text-white/50">
          For Indian family clinics. Built for DPDP-aligned handling of patient data.
        </p>
      </aside>
      <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
