import { isAdmin, unauthorized } from "@/lib/auth/admin";
import { setJobStatus } from "@/lib/jobs/create";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return unauthorized();
  const { id } = await context.params;
  const body = (await request.json()) as { status?: "paused" | "running" | "cancelled" };
  if (!body.status) return Response.json({ error: "status required" }, { status: 400 });
  await setJobStatus(id, body.status);
  return Response.json({ ok: true });
}
