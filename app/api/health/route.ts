import { missingEnv, missingPipelineEnv } from "@/lib/env";

export async function GET() {
  const missing = missingEnv();
  const pipeline = missingPipelineEnv();
  return Response.json({
    ok: missing.length === 0,
    missing,
    pipeline,
  });
}
