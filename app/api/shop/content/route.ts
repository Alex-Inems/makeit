import { supabaseAdmin } from "@/lib/supabase/admin";
import { shopError } from "@/lib/shop/guard";
import { peekStorefrontShop, publicShop } from "@/lib/shop/shop";

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const { searchParams } = new URL(request.url);
    const page = searchParams.get("page");
    const policy = searchParams.get("policy");
    const blog = searchParams.get("blog");
    const article = searchParams.get("article");
    const db = supabaseAdmin();
    const visible = publicShop(shop);
    if (page) {
      const { data } = await db.from("pages").select("*").eq("shop_id", shop.id).eq("handle", page).maybeSingle();
      return Response.json({ page: data, shop: visible });
    }
    if (policy) {
      const { data } = await db.from("policies").select("*").eq("shop_id", shop.id).eq("handle", policy).maybeSingle();
      return Response.json({ policy: data, shop: visible });
    }
    if (blog && article) {
      const { data: b } = await db.from("blogs").select("id, title, handle").eq("shop_id", shop.id).eq("handle", blog).maybeSingle();
      const { data } = await db
        .from("articles")
        .select("*")
        .eq("shop_id", shop.id)
        .eq("handle", article)
        .maybeSingle();
      return Response.json({ blog: b, article: data, shop: visible });
    }
    const { data: articles } = await db.from("articles").select("*").eq("shop_id", shop.id).order("published_at", { ascending: false });
    return Response.json({ articles: articles ?? [], shop: visible });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
