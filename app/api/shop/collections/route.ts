import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { handleize } from "@/lib/shop/handle";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const db = supabaseAdmin();
    const listed = await db.from("collections").select("id, title, handle").eq("shop_id", shop.id).order("title");
    if (listed.error) return shopError(listed.error);
    const rows = listed.data ?? [];
    if (!rows.some((item) => item.handle !== "all")) {
      const created = await db
        .from("collections")
        .insert({
          shop_id: shop.id,
          title: "General",
          handle: "general",
          body_html: "",
          collection_type: "custom",
          published_at: new Date().toISOString(),
        })
        .select("id, title, handle")
        .maybeSingle();
      if (created.data) rows.push(created.data);
    }
    return Response.json({ collections: rows });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = await request.json();
    const title = String(body.title || "").trim();
    if (!title) return Response.json({ error: "Type a category name" }, { status: 400 });
    const { data, error } = await supabaseAdmin()
      .from("collections")
      .insert({
        shop_id: shop.id,
        title,
        handle: handleize(title),
        body_html: body.body_html ?? "",
        collection_type: body.collection_type || "custom",
        published_at: new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error) return shopError(error);
    if (Array.isArray(body.product_ids)) {
      for (const [index, productId] of body.product_ids.entries()) {
        await supabaseAdmin().from("collection_products").insert({
          collection_id: data.id,
          product_id: productId,
          position: index + 1,
        });
      }
    }
    return Response.json({ collection: data }, { status: 201 });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
