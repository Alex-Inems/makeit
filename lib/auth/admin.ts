import "server-only";

import { cookies } from "next/headers";
import { adminSecret } from "@/lib/env";
import { ADMIN_COOKIE } from "./constants";

export { ADMIN_COOKIE };

export async function isAdmin() {
  try {
    const jar = await cookies();
    return jar.get(ADMIN_COOKIE)?.value === adminSecret();
  } catch {
    return false;
  }
}

export function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}
