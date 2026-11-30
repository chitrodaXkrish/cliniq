import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { DemoStoreProvider } from "@/lib/demo-store";
import DemoRouteGuard from "@/components/demo-route-guard";

export const metadata: Metadata = {
  title: "CLINIQ — Clinic operating system",
  description: "Simple, fast software for independent family clinics.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-full font-sans antialiased">
        <DemoStoreProvider>
          <DemoRouteGuard>{children}</DemoRouteGuard>
        </DemoStoreProvider>
      </body>
    </html>
  );
}
