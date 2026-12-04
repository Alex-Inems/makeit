import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const shop = await getShop();
  const { data, error } = await supabaseAdmin()
    .from("customers")
    .select("*, customer_addresses(*), orders(id, name, total_price, financial_status, created_at)")
    .eq("id", id)
    .eq("shop_id", shop.id)
    .maybeSingle();
  if (error) return shopError(error);
  if (!data) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ customer: data });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const shop = await getShop();
  const body = await request.json();
  const { error } = await supabaseAdmin()
    .from("customers")
    .update({
      email: body.email,
      first_name: body.first_name,
      last_name: body.last_name,
      phone: body.phone,
      note: body.note,
      accepts_marketing: body.accepts_marketing,
      tags: Array.isArray(body.tags) ? body.tags : undefined,
      state: body.state,
    })
    .eq("id", id)
    .eq("shop_id", shop.id);
  if (error) return shopError(error);
  const { data } = await supabaseAdmin()
    .from("customers")
    .select("*, customer_addresses(*), orders(id, name, total_price, financial_status, created_at)")
    .eq("id", id)
    .eq("shop_id", shop.id)
    .single();
  return Response.json({ customer: data });
}
