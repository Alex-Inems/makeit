import { missingEnv } from "@/lib/env";

export async function GET() {
  const missing = missingEnv();
  return Response.json({
    ok: missing.length === 0,
    missing,
  });
}
