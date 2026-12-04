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
      .from("customers")
      .insert({
        shop_id: shop.id,
        email: body.email,
        first_name: body.first_name,
        last_name: body.last_name,
        phone: body.phone,
        accepts_marketing: Boolean(body.accepts_marketing),
        tags: Array.isArray(body.tags) ? body.tags : String(body.tags || "").split(",").map((t: string) => t.trim()).filter(Boolean),
        note: body.note ?? null,
      })
      .select("*")
      .single();
    if (error) return shopError(error);
    if (body.address1) {
      await supabaseAdmin().from("customer_addresses").insert({
        customer_id: data.id,
        first_name: body.first_name,
        last_name: body.last_name,
        address1: body.address1,
        city: body.city,
        country_code: body.country_code || "NG",
        zip: body.zip,
        phone: body.phone,
        default_address: true,
      });
    }
    return Response.json({ customer: data }, { status: 201 });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
