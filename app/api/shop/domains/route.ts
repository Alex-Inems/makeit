import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";
import {
  addCustomDomain,
  dnsInstructions,
  listShopDomains,
  normalizeCustomHost,
  platformTargetHost,
  preferredStorefrontUrl,
  refreshCustomDomain,
  removeCustomDomain,
  setPrimaryDomain,
} from "@/lib/shop/domains";
import { vercelDomainsConfigured } from "@/lib/hosting/vercel-domains";
import { shopSlug, storefrontPath } from "@/lib/shop/url";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const domains = await listShopDomains(shop.id);
    const slug = shopSlug(shop);
    return Response.json({
      shop: {
        id: shop.id,
        name: shop.name,
        shop_domain: shop.shop_domain,
        primary_domain: shop.primary_domain,
        platform_link: storefrontPath(slug),
        public_link: preferredStorefrontUrl(shop),
      },
      domains,
      target: platformTargetHost(),
      auto_connect: vercelDomainsConfigured(),
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = (await request.json()) as { host?: string; make_primary?: boolean };
    const host = normalizeCustomHost(String(body.host || ""));
    const result = await addCustomDomain(shop, host, body.make_primary !== false);
    const domains = await listShopDomains(shop.id);
    const dns = await dnsInstructions(result.host);
    return Response.json(
      {
        ok: true,
        ...result,
        domains,
        dns,
        public_link: preferredStorefrontUrl({ ...shop, primary_domain: result.host }),
      },
      { status: result.existing ? 200 : 201 },
    );
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = (await request.json()) as { host?: string; action?: string };
    const host = normalizeCustomHost(String(body.host || ""));
    if (body.action === "primary") {
      await setPrimaryDomain(shop, host);
      const domains = await listShopDomains(shop.id);
      return Response.json({ ok: true, domains, public_link: preferredStorefrontUrl({ ...shop, primary_domain: host }) });
    }
    if (body.action === "verify" || body.action === "refresh") {
      const status = await refreshCustomDomain(host);
      return Response.json({ ok: true, ...status });
    }
    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function DELETE(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const body = (await request.json()) as { host?: string };
    await removeCustomDomain(shop, String(body.host || ""));
    const refreshed = await getShop();
    const domains = await listShopDomains(shop.id);
    return Response.json({ ok: true, domains, public_link: preferredStorefrontUrl(refreshed) });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
