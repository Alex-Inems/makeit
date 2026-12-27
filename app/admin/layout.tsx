import type { ReactNode } from "react";

export default function PlatformAdminLayout({ children }: { children: ReactNode }) {
  return <div className="admin-app min-h-svh">{children}</div>;
}
