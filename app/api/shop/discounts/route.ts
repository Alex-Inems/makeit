import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = await request.json();
    const { data, error } = await supabaseAdmin()
      .from("discounts")
      .insert({
        shop_id: shop.id,
        title: body.title,
        value_type: body.value_type || "percentage",
        value: Number(body.value || 0),
        starts_at: new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error) return shopError(error);
    if (body.code) {
      await supabaseAdmin().from("discount_codes").insert({ discount_id: data.id, code: String(body.code).toUpperCase() });
    }
    return Response.json({ discount: data }, { status: 201 });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
