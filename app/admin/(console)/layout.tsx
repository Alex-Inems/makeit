import { Suspense } from "react";
import { AdminShell } from "@/components/admin/shell";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-app">
      <Suspense fallback={<div className="min-h-svh bg-background" />}>
        <AdminShell>{children}</AdminShell>
      </Suspense>
    </div>
  );
}
