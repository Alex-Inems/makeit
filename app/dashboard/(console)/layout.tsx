import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { AdminAuthGate } from "@/components/admin/auth-gate";
import { AdminShell } from "@/components/admin/shell";
import { AuthEnterScreen } from "@/components/admin/auth-enter";
import { DashEnterResume } from "@/components/admin/dash-enter-resume";
import { requireMerchantPage } from "@/lib/auth/require-merchant-page";

export const metadata: Metadata = {
  title: "Yangaa",
  applicationName: "Yangaa",
  manifest: "/dashboard/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Yangaa",
    statusBarStyle: "default",
  },
  icons: {
    apple: "/dashboard/icons/apple-touch-icon.png",
    icon: [
      { url: "/dashboard/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/dashboard/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#1E40AF",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-app">
      <DashEnterResume />
      <Suspense fallback={<AuthEnterScreen mode="hold" />}>
        <MerchantConsole>{children}</MerchantConsole>
      </Suspense>
    </div>
  );
}

async function MerchantConsole({ children }: { children: React.ReactNode }) {
  await requireMerchantPage();
  return (
    <AdminAuthGate>
      <AdminShell>{children}</AdminShell>
    </AdminAuthGate>
  );
}
