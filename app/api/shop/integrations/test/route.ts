import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { testIntegration } from "@/lib/shop/integrations";

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = (await request.json().catch(() => ({}))) as { slug?: string };
    const slug = String(body.slug || "").trim();
    const { data } = await supabaseAdmin().from("shop_settings").select("brand").eq("shop_id", shop.id).maybeSingle();
    const brand = data?.brand && typeof data.brand === "object" ? (data.brand as { integrations?: Record<string, Record<string, unknown>> }) : {};
    const key = slug === "facebook-pixel" ? "meta" : slug;
    const result = await testIntegration(slug, brand.integrations?.[key]);
    return Response.json(result);
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
