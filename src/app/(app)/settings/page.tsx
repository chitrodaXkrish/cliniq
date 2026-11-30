import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { withTenant } from "@/lib/tenant";
import { Card, PageHeader } from "@/components/ui";
import SettingsForm, { type ClinicSettings } from "./settings-form";

export default async function SettingsPage() {
  const session = await requireSession();
  if (session.role !== "doctor") redirect("/patients");

  const data = await withTenant(
    { clinicId: session.clinicId!, userId: session.userId },
    async (c) => {
      const clinic = await c.query<ClinicSettings>(
        `select c.name, c.doctor_display_name, c.phone, c.email, c.address_line1, c.city, c.state,
                c.pincode, c.consultation_fee, c.languages, cm.qualifications, cm.registration_number
           from clinics c
           join clinic_members cm on cm.clinic_id = c.id and cm.user_id = $2
          where c.id = $1`,
        [session.clinicId, session.userId],
      );
      return clinic.rows[0] ?? null;
    },
  );
  if (!data) redirect("/dashboard");

  return (
    <>
      <PageHeader
        title="Clinic settings"
        subtitle="Printed on prescriptions and receipts. Only the doctor can change these."
      />
      <SettingsForm clinic={data} />
      <Card className="mt-4 p-5">
        <h2 className="text-sm font-semibold text-navy">Data &amp; isolation</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Every patient record is scoped to this clinic by a PostgreSQL row-level security
          policy. A request carrying another clinic&apos;s context cannot read or write your
          records, even if an identifier is guessed. Patient data is never shown across clinics
          in reports.
        </p>
      </Card>
    </>
  );
}
