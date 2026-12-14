import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import { handleize } from "@/lib/shop/handle";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const { id } = await params;
    const { data, error } = await supabaseAdmin()
      .from("collections")
      .select("id, title, handle, body_html, collection_type, published_at, collection_products(product_id, position)")
      .eq("shop_id", shop.id)
      .eq("id", id)
      .maybeSingle();
    if (error) return shopError(error);
    if (!data) return Response.json({ error: "Category not found" }, { status: 404 });
    return Response.json({ collection: data });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const { id } = await params;
    const body = await request.json();
    const title = String(body.title || "").trim();
    if (!title) return Response.json({ error: "Title is required" }, { status: 400 });

    const { data, error } = await supabaseAdmin()
      .from("collections")
      .update({
        title,
        handle: handleize(title),
        body_html: String(body.body_html ?? ""),
        collection_type: String(body.collection_type || "custom"),
        updated_at: new Date().toISOString(),
      })
      .eq("shop_id", shop.id)
      .eq("id", id)
      .select("id, title, handle, body_html, collection_type")
      .maybeSingle();
    if (error) return shopError(error);
    if (!data) return Response.json({ error: "Category not found" }, { status: 404 });

    if (Array.isArray(body.product_ids)) {
      await supabaseAdmin().from("collection_products").delete().eq("collection_id", id);
      const rows = body.product_ids
        .map((productId: unknown, index: number) => ({
          collection_id: id,
          product_id: String(productId),
          position: index + 1,
        }))
        .filter((row: { product_id: string }) => Boolean(row.product_id));
      if (rows.length) {
        const { error: linkError } = await supabaseAdmin().from("collection_products").insert(rows);
        if (linkError) return shopError(linkError);
      }
    }

    return Response.json({ collection: data });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const { id } = await params;
    const { data: existing } = await supabaseAdmin()
      .from("collections")
      .select("handle")
      .eq("shop_id", shop.id)
      .eq("id", id)
      .maybeSingle();
    if (!existing) return Response.json({ error: "Category not found" }, { status: 404 });
    if (existing.handle === "all") {
      return Response.json({ error: "The All category cannot be deleted" }, { status: 400 });
    }
    const { error } = await supabaseAdmin().from("collections").delete().eq("shop_id", shop.id).eq("id", id);
    if (error) return shopError(error);
    return Response.json({ ok: true });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
