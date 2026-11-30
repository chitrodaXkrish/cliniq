import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { withTenant } from "@/lib/tenant";
import { Avatar, Badge, Card, PageHeader, formatDate } from "@/components/ui";
import AddStaffForm from "./add-staff-form";

export type StaffRow = {
  user_id: string;
  full_name: string;
  email: string;
  role: "doctor" | "receptionist";
  is_active: boolean;
  created_at: string;
};

export default async function StaffPage() {
  const session = await requireSession();
  if (session.role !== "doctor") redirect("/patients");

  const members = await withTenant(
    { clinicId: session.clinicId!, userId: session.userId },
    async (c) => {
      const res = await c.query<StaffRow>(
        `select cm.user_id, u.full_name, u.email, cm.role, cm.is_active, cm.created_at
           from clinic_members cm
           join users u on u.id = cm.user_id
          where cm.clinic_id = $1
          order by cm.role, cm.created_at`,
        [session.clinicId],
      );
      return res.rows;
    },
  );

  return (
    <>
      <PageHeader
        title="Staff"
        subtitle="Your receptionist gets their own login. They can register and find patients, and cannot change clinic settings or see clinical notes editing."
      />

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="overflow-hidden lg:col-span-3">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold text-navy">Clinic team</h2>
          </div>
          <ul className="divide-y divide-line">
            {members.map((m) => (
              <li key={m.user_id} className="flex items-center gap-3 px-5 py-4">
                <Avatar name={m.full_name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{m.full_name}</p>
                  <p className="truncate text-xs text-muted">{m.email}</p>
                </div>
                <div className="shrink-0 text-right">
                  <Badge tone={m.role === "doctor" ? "teal" : "neutral"}>
                    {m.role === "doctor" ? "Doctor" : "Receptionist"}
                  </Badge>
                  <p className="mt-1 text-[11px] text-muted">Since {formatDate(m.created_at)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-navy">Add receptionist</h2>
          <p className="mt-1 text-xs text-muted">
            Sets up a login for the front desk. Share the password with them directly.
          </p>
          <div className="mt-4">
            <AddStaffForm />
          </div>
        </Card>
      </div>
    </>
  );
}
