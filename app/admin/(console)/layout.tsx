import { AdminShell } from "@/components/admin/shell";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-app">
      <AdminShell>{children}</AdminShell>
    </div>
  );
}
