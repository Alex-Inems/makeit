export async function saveShopLook(input: { tagline?: string; logo?: File | null; hero?: File | null }) {
  let logo_url = "";
  let banner_url = "";
  if (input.logo && input.logo.size) {
    const body = new FormData();
    body.set("file", input.logo);
    body.set("kind", "logo");
    const res = await fetch("/api/shop/brand/media", { method: "POST", body });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Could not upload logo");
    logo_url = json.url;
  }
  if (input.hero && input.hero.size) {
    const body = new FormData();
    body.set("file", input.hero);
    body.set("kind", "banner");
    const res = await fetch("/api/shop/brand/media", { method: "POST", body });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Could not upload shop photo");
    banner_url = json.url;
  }
  const res = await fetch("/api/shop/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      shop: logo_url ? { logo_url } : undefined,
      settings: {
        brand: {
          ...(input.tagline !== undefined ? { tagline: input.tagline.trim() } : {}),
          ...(banner_url ? { banner_url } : {}),
        },
      },
    }),
  });
  if (!res.ok) throw new Error("Could not save how your shop looks.");
}

export async function markLookSet() {
  await fetch("/api/shop/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ look_set: true }),
  });
}
