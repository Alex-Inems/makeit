import { isAdmin, unauthorized } from "@/lib/auth/admin";
import { tickJobs } from "@/lib/jobs/runner";

export async function POST() {
  if (!(await isAdmin())) return unauthorized();
  try {
    const result = await tickJobs();
    return Response.json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : error && typeof error === "object" && "message" in error
          ? String((error as { message: unknown }).message)
          : JSON.stringify(error);
    return Response.json({ error: message }, { status: 500 });
  }
}
