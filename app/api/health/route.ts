import { healthStatus } from "@/lib/env";

export async function GET() {
  return Response.json(healthStatus());
}
