"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDemoStore } from "@/lib/demo-store";

export default function HomePage() {
  const { ready, account, workspace } = useDemoStore();
  const router = useRouter();
  useEffect(() => {
    if (ready) router.replace(account ? workspace.clinic ? "/dashboard" : "/onboarding" : "/login");
  }, [ready, account, workspace.clinic, router]);
  return <div className="min-h-screen bg-canvas" aria-busy="true" />;
}
