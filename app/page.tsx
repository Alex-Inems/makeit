import { redirect } from "next/navigation";
import { WAITLIST_PATH } from "@/lib/platform/waitlist-launch";

export default function Page() {
  redirect(WAITLIST_PATH);
}
