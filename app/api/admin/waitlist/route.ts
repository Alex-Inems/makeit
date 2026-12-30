import { NextResponse } from "next/server";
import { deleteWaitlistLeads, listWaitlistAdminLeads, markWaitlistMessageSent } from "@/lib/platform/waitlist";
import { isPlatformAdmin } from "@/lib/platform/session";

export async function POST(request: Request) {
  if (!(await isPlatformAdmin())) {
    return NextResponse.json({ error: "Sign in to the CRM first." }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { action?: string; ids?: string[] };
  const ids = Array.isArray(body.ids) ? body.ids.filter((id) => typeof id === "string") : [];
  if (!ids.length) return NextResponse.json({ error: "Select at least one person." }, { status: 400 });
  try {
    if (body.action === "delete") await deleteWaitlistLeads(ids);
    else if (body.action === "sent") await markWaitlistMessageSent(ids, true);
    else if (body.action === "unsent") await markWaitlistMessageSent(ids, false);
    else return NextResponse.json({ error: "Unknown action." }, { status: 400 });
    const leads = await listWaitlistAdminLeads();
    return NextResponse.json({ ok: true, leads });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update the waitlist.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
