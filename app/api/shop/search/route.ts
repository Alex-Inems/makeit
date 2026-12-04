import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";

export async function GET(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const q = new URL(request.url).searchParams.get("q")?.trim();
  if (!q) return Response.json({ products: [], orders: [], customers: [] });
  try {
    const shop = await getShop();
    const db = supabaseAdmin();
    const like = `%${q}%`;
    const [products, orders, customers] = await Promise.all([
      db.from("products").select("id, title, handle, status").eq("shop_id", shop.id).ilike("title", like).limit(8),
      db.from("orders").select("id, name, email, total_price").eq("shop_id", shop.id).or(`name.ilike.${like},email.ilike.${like}`).limit(8),
      db.from("customers").select("id, email, first_name, last_name").eq("shop_id", shop.id).or(`email.ilike.${like},first_name.ilike.${like},last_name.ilike.${like}`).limit(8),
    ]);
    return Response.json({
      products: products.data ?? [],
      orders: orders.data ?? [],
      customers: customers.data ?? [],
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
