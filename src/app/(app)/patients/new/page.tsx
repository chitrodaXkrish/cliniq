import Link from "@/components/nav-link";
import { requireSession } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import NewPatientForm from "./new-patient-form";

export default async function NewPatientPage() {
  await requireSession();
  return (
    <>
      <PageHeader title="Register patient" subtitle="A clinic ID is generated automatically, e.g. P-0001." />
      <div className="mb-4">
        <Link href="/patients" className="text-sm text-muted hover:text-ink">
          ← Back to patients
        </Link>
      </div>
      <NewPatientForm />
    </>
  );
}
