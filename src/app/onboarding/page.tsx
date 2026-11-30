import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/app/actions";
import OnboardingForm from "./onboarding-form";

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.clinicId) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy text-xs font-bold text-white">
              C
            </span>
            <span className="text-sm font-semibold text-navy">CLINIQ setup</span>
          </div>
          <form action={logoutAction}>
            <button className="text-sm text-muted hover:text-ink">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-ink">Step 1 of 1</p>
        <h1 className="mt-2 text-2xl font-semibold text-navy sm:text-3xl">
          Set up your clinic profile
        </h1>
        <p className="mt-2 text-sm text-muted">
          These details appear on prescriptions and receipts. You can edit them later in Settings.
        </p>
        <div className="mt-7">
          <OnboardingForm defaultDoctorName={session.fullName} />
        </div>
      </main>
    </div>
  );
}
