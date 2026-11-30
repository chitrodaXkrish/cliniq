import { redirect } from "next/navigation";
import Link from "@/components/nav-link";
import { getSession } from "@/lib/auth";
import RegisterForm from "./register-form";

export default async function RegisterPage() {
  const session = await getSession();
  if (session?.clinicId) redirect("/dashboard");
  return (
    <div>
      <h2 className="text-2xl font-semibold text-navy">Create your clinic account</h2>
      <p className="mt-1.5 text-sm text-muted">
        One account per clinic owner. Your receptionist gets their own login later.
      </p>
      <div className="mt-7">
        <RegisterForm />
      </div>
      <p className="mt-6 text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-teal-ink hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
