import { markClicked } from "@/backend/mail/events";
import { destinationFromToken } from "@/backend/mail/track";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const destination = destinationFromToken(url.searchParams.get("u") || "");
  if (!destination) return Response.json({ error: "Missing link" }, { status: 400 });
  await markClicked(url.searchParams.get("m") || "").catch(() => undefined);
  return Response.redirect(destination, 302);
}
