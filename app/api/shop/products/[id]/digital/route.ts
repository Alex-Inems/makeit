import { requireAdmin, shopError } from "@/lib/shop/guard";
import { productWithVariants } from "@/lib/shop/catalog";
import { clearDigitalFile, setProductDigitalFlag, uploadDigitalFile } from "@/lib/shop/digital";
import { getShop } from "@/lib/shop/shop";

export const maxDuration = 60;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;
    const shop = await getShop();
    const type = request.headers.get("content-type") || "";
    if (!type.includes("multipart/form-data")) {
      return Response.json({ error: "Upload a file as multipart form data." }, { status: 400 });
    }
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) {
      return Response.json({ error: "Choose a file to sell." }, { status: 400 });
    }
    const meta = await uploadDigitalFile(shop.id, id, file);
    const product = await productWithVariants({ id });
    return Response.json({ ok: true, digital: meta, product });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;
    const shop = await getShop();
    const body = (await request.json()) as { is_digital?: boolean };
    await setProductDigitalFlag(shop.id, id, Boolean(body.is_digital));
    const product = await productWithVariants({ id });
    return Response.json({ ok: true, product });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;
    const shop = await getShop();
    await clearDigitalFile(shop.id, id);
    const product = await productWithVariants({ id });
    return Response.json({ ok: true, product });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
