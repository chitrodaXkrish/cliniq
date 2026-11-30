"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useDemoStore } from "@/lib/demo-store";

const publicRoutes = new Set(["/login", "/register"]);

export default function DemoRouteGuard({ children }: { children: React.ReactNode }) {
  const { ready, account, workspace } = useDemoStore();
  const pathname = usePathname();
  const router = useRouter();
  const isPublic = publicRoutes.has(pathname);
  const hasClinic = Boolean(workspace.clinic);

  useEffect(() => {
    if (!ready) return;
    if (!account && !isPublic) router.replace("/login");
    else if (account && isPublic) router.replace(hasClinic ? "/dashboard" : "/onboarding");
    else if (account && pathname === "/onboarding" && hasClinic) router.replace("/dashboard");
    else if (account && pathname !== "/onboarding" && !hasClinic) router.replace("/onboarding");
    else if (account && pathname === "/select-clinic") router.replace("/dashboard");
  }, [ready, account, hasClinic, isPublic, pathname, router]);

  if (!ready) return <div className="min-h-screen bg-canvas" aria-busy="true" />;
  if (!account && !isPublic) return null;
  if (account && isPublic) return null;
  if (account && pathname === "/onboarding" && hasClinic) return null;
  if (account && pathname !== "/onboarding" && !hasClinic) return null;
  if (account && pathname === "/select-clinic") return null;
  return children;
}
