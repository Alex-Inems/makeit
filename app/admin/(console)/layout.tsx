import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/shell";

export const metadata: Metadata = {
  title: "MAKEIT",
  applicationName: "MAKEIT",
  manifest: "/admin/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "MAKEIT",
    statusBarStyle: "black",
  },
  icons: {
    apple: "/admin/icons/apple-touch-icon.png",
    icon: [
      { url: "/admin/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/admin/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#E87B45",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-app">
      <Suspense fallback={<div className="min-h-svh bg-background" />}>
        <AdminShell>{children}</AdminShell>
      </Suspense>
    </div>
  );
}
