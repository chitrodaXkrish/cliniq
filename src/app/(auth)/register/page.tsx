import Link from "@/components/nav-link";

export default function RegisterPage() {
  return <div><h2 className="text-2xl font-semibold text-navy">Demo accounts only</h2><p className="mt-2 text-sm text-muted">This prototype uses the two predefined CLINIQ accounts.</p><Link href="/login" className="btn-primary mt-6 inline-flex">Back to sign in</Link></div>;
}
