import { requireEmailVerifiedForSelling } from "@/lib/auth/email-verification";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { publishProduct, productImageCount } from "@/lib/shop/catalog";
import { getShop } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Publish draft products that already have photos (unblocks shops stuck after email gate). */
export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const gate = await requireEmailVerifiedForSelling();
    if (!gate.ok) {
      return Response.json({ error: gate.error, email_verification_required: true }, { status: gate.status });
    }
    const shop = await getShop();
    const db = supabaseAdmin();
    const { data: drafts } = await db
      .from("products")
      .select("id, title")
      .eq("shop_id", shop.id)
      .eq("status", "draft");
    const published: string[] = [];
    for (const row of drafts ?? []) {
      if (!(await productImageCount(row.id))) continue;
      try {
        await publishProduct(row.id);
        published.push(row.id);
      } catch {
        // Skip digital-without-file etc.
      }
    }
    return Response.json({ ok: true, published: published.length, ids: published });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
