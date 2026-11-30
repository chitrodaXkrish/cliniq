import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { withTenant } from "@/lib/tenant";
import AppShell from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  if (session.isMock) {
    return (
      <AppShell
        clinicName="CLINIQ Demo Workspace"
        userName={session.fullName}
        role="doctor"
        isMock
      >
        {children}
      </AppShell>
    );
  }
  if (!session.clinicId) redirect("/onboarding");
  if (!session.role) redirect("/select-clinic");

  const clinic = await withTenant(
    { clinicId: session.clinicId, userId: session.userId },
    async (c) => {
      const res = await c.query<{ name: string }>("select name from clinics where id = $1", [
        session.clinicId,
      ]);
      return res.rows[0] ?? null;
    },
  );
  if (!clinic) redirect("/login");

  return (
    <AppShell clinicName={clinic.name} userName={session.fullName} role={session.role}>
      {children}
    </AppShell>
  );
}
