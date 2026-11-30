import { redirect } from "next/navigation";
import { getSession, listMemberships } from "@/lib/auth";
import { selectClinicAction } from "@/app/actions";
import { Badge, Card } from "@/components/ui";

export default async function SelectClinicPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const memberships = await listMemberships(session.userId);
  if (memberships.length === 0) redirect("/onboarding");
  if (memberships.length === 1) {
    const { setSessionClinic } = await import("@/lib/auth");
    await setSessionClinic(session.userId, session.sessionId, memberships[0].clinic_id);
    redirect("/dashboard");
  }
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5 py-12">
      <h1 className="text-2xl font-semibold text-navy">Choose a clinic</h1>
      <p className="mt-1.5 text-sm text-muted">You have access to more than one workspace.</p>
      <div className="mt-6 space-y-3">
        {memberships.map((m) => (
          <form key={m.clinic_id} action={selectClinicAction}>
            <input type="hidden" name="clinicId" value={m.clinic_id} />
            <button className="w-full text-left">
              <Card className="flex items-center justify-between p-4 transition-colors hover:border-teal/40">
                <div>
                  <p className="text-sm font-medium text-ink">{m.clinic_name}</p>
                  <p className="mt-0.5 text-xs text-muted">{m.role === "doctor" ? "Doctor" : "Receptionist"}</p>
                </div>
                <Badge tone="teal">Open</Badge>
              </Card>
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
