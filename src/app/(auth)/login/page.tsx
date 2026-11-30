import { redirect } from "next/navigation";
import Link from "@/components/nav-link";
import { getSession } from "@/lib/auth";
import LoginForm from "./login-form";

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect(session.clinicId ? "/dashboard" : "/onboarding");
  }
  return (
    <div>
      <h2 className="text-2xl font-semibold text-navy">Welcome back</h2>
      <p className="mt-1.5 text-sm text-muted">Sign in to your clinic workspace.</p>
      <div className="mt-7">
        <LoginForm />
      </div>
      <p className="mt-6 text-sm text-muted">
        New to CLINIQ?{" "}
        <Link href="/register" className="font-medium text-teal-ink hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
