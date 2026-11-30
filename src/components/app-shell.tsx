"use client";

import Link from "@/components/nav-link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  UserRound,
  ClipboardList,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { cx } from "@/components/ui";
import { useDemoStore } from "@/lib/demo-store";

type Role = "doctor" | "receptionist";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, roles: ["doctor", "receptionist"] },
  { href: "/patients", label: "Patients", icon: Users, roles: ["doctor", "receptionist"] },
  { href: "/visits", label: "Visits", icon: ClipboardList, roles: ["doctor", "receptionist"] },
  { href: "/staff", label: "Staff", icon: UserRound, roles: ["doctor"] },
  { href: "/settings", label: "Clinic settings", icon: Settings, roles: ["doctor"] },
] as const;

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { account, workspace, logout } = useDemoStore();
  const router = useRouter();
  if (!account) return null;
  const userName = account.fullName;
  const role: Role = account.role;
  const clinicName = workspace.clinic?.name ?? "Your clinic";
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = nav.filter((item) => (item.roles as readonly string[]).includes(role));
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const signOut = () => { logout(); router.replace("/login"); };

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const navLinks = (
    <>
      {items.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setOpen(false)}
          aria-current={isActive(href) ? "page" : undefined}
          className={cx(
            "flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-[13px] transition-colors",
            isActive(href)
              ? "bg-lime font-semibold text-ink"
              : "text-white/65 hover:bg-white/10 hover:text-white",
          )}
        >
          {isActive(href) ? <span className="h-1.5 w-1.5 rounded-full bg-ink" /> : null}
          {label}
        </Link>
      ))}
    </>
  );

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-3 px-4 pt-5 sm:px-6 lg:pt-6">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="text-[22px] leading-none text-ink" aria-hidden>
            ✳
          </span>
          <span className="text-[17px] font-semibold tracking-[-0.01em] text-ink">cliniq</span>
        </Link>

        <nav className="ml-1 hidden items-center gap-1 rounded-full bg-charcoal-deep/95 p-1.5 lg:flex">
          {navLinks}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <span className="hidden items-center gap-1.5 sm:flex">
            <button type="button" className="icon-btn relative" aria-label="Notifications">
              <Bell size={16} strokeWidth={1.8} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-lime" />
            </button>
            <Link href="/settings" className="icon-btn" aria-label="Settings">
              <Settings size={16} strokeWidth={1.8} />
            </Link>
          </span>
          <details className="group relative">
            <summary
              className="flex h-9 w-9 list-none cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#c9d3e6] to-[#7f90ab] text-[11px] font-semibold text-white shadow-tile ring-2 ring-white marker:content-none"
              aria-label="Profile menu"
              title={userName}
            >
              {initials || "?"}
            </summary>
            <div
              role="menu"
              className="absolute right-0 top-11 z-30 hidden w-60 overflow-hidden rounded-2xl bg-white shadow-card group-open:block"
            >
              <div className="border-b border-line/70 px-4 py-3">
                <p className="truncate text-sm font-semibold text-ink">{userName}</p>
                <p className="truncate text-[11px] text-muted">
                  {role === "doctor" ? "Doctor" : "Receptionist"} · {clinicName}
                </p>
              </div>
              <Link
                href="/settings"
                className="flex items-center gap-2 px-4 py-2.5 text-sm text-ink hover:bg-canvas"
                role="menuitem"
              >
                <Settings size={15} className="text-muted" /> Clinic settings
              </Link>
              <button
                  onClick={signOut}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-ink hover:bg-canvas"
                  role="menuitem"
                >
                  <LogOut size={15} className="text-muted" /> Sign out
              </button>
            </div>
          </details>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="icon-btn lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>

        <div className="w-full lg:hidden">
          <nav className="mt-1 flex items-center gap-1 overflow-x-auto rounded-full bg-charcoal-deep/95 p-1.5">
            {navLinks}
          </nav>
        </div>

        {open ? (
          <div className="w-full rounded-2xl bg-white p-3 shadow-card lg:hidden">
            <p className="px-3 text-sm font-medium text-ink">{userName}</p>
            <p className="px-3 text-xs text-muted">
              {role === "doctor" ? "Doctor" : "Receptionist"} · {clinicName}
            </p>
            <div className="mt-2 px-3">
              <button onClick={signOut} className="flex items-center gap-2 py-1 text-xs text-muted hover:text-ink">
                <LogOut size={13} /> Sign out
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-[1280px] px-4 pb-10 pt-4 sm:px-6">
        <div className="mb-3 flex items-center justify-between text-[11px] text-muted lg:hidden">
          <span>{clinicName}</span>
          <span>{role === "doctor" ? "Doctor" : "Receptionist"}</span>
        </div>
        {children}
      </main>
    </div>
  );
}
