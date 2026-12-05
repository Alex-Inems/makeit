"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Button, Field, PageHeader } from "@/components/admin/ui";
import { readJson } from "@/lib/http/json";
import { storefrontPath } from "@/lib/shop/url";
import { getThemePreset, type ShopTheme, type ThemeSection, type ThemeSettings } from "@/lib/themes/presets";

type ThemePayload = {
  theme?: ShopTheme | null;
  shop?: { name?: string; myshopify_domain?: string; primary_domain?: string | null };
  error?: string;
};

export default function CustomizePage() {
  return (
    <Suspense fallback={<div className="min-h-40" />}>
      <CustomizeBody />
    </Suspense>
  );
}

function CustomizeBody() {
  const params = useParams<{ id: string }>();
  const [theme, setTheme] = useState<ShopTheme | null>(null);
  const [shop, setShop] = useState<{ name?: string; myshopify_domain?: string; primary_domain?: string | null } | null>(null);
  const [settings, setSettings] = useState<ThemeSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    void fetch(`/api/shop/themes/${params.id}`)
      .then((res) => readJson<ThemePayload>(res, { theme: null, error: "Theme not found" }))
      .then((json) => {
        if (json.theme) {
          setTheme(json.theme);
          setSettings(json.theme.settings);
        }
        if (json.shop) setShop(json.shop);
        if (json.error) setError(json.error);
      });
  }, [params.id]);

  const previewSrc = useMemo(() => {
    if (!shop || !theme) return "";
    const origin = storefrontPath(shop);
    const join = origin.includes("?") ? "&" : "?";
    return `${origin}${join}preview_theme_id=${theme.id}&t=${frame}`;
  }, [shop, theme, frame]);

  async function save() {
    if (!settings) return;
    setSaving(true);
    setError("");
    const res = await fetch(`/api/shop/themes/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings }),
    });
    const json = await readJson<ThemePayload>(res, { error: "Could not save" });
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save");
      return;
    }
    if (json.theme) {
      setTheme(json.theme);
      setSettings(json.theme.settings);
    }
    setFrame((value) => value + 1);
  }

  if (!theme || !settings) {
    return <p className="text-sm text-muted">{error || "Loading theme…"}</p>;
  }

  const preset = getThemePreset(theme.preset);

  function update<K extends keyof ThemeSettings>(key: K, value: ThemeSettings[K]) {
    setSettings((current) => (current ? { ...current, [key]: value } : current));
  }

  function moveSection(index: number, dir: -1 | 1) {
    setSettings((current) => {
      if (!current) return current;
      const next = [...current.sections];
      const swap = index + dir;
      if (swap < 0 || swap >= next.length) return current;
      const [item] = next.splice(index, 1);
      next.splice(swap, 0, item);
      return { ...current, sections: next };
    });
  }

  function patchSection(index: number, patch: Partial<ThemeSection>) {
    setSettings((current) => {
      if (!current) return current;
      const sections = current.sections.map((section, i) => (i === index ? { ...section, ...patch } : section));
      return { ...current, sections };
    });
  }

  return (
    <div>
      <PageHeader
        title={`Customize ${theme.name}`}
        subtitle={preset.description}
        secondary={
          <Link href="/admin/online-store/themes" className="text-[13px] text-muted hover:underline">
            Themes
          </Link>
        }
        primary={
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
      />
      {error ? <p className="mb-3 text-[13px] text-[#8e0b21]">{error}</p> : null}
      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        <aside className="p-card max-h-[calc(100svh-8rem)] space-y-6 overflow-auto p-4">
          <section>
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">Theme settings</h2>
            <div className="mt-3">
              <p className="mb-1 text-[13px] font-medium">Announcement</p>
              <label className="flex items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={settings.announcement.enabled}
                  onChange={(event) => update("announcement", { ...settings.announcement, enabled: event.target.checked })}
                />
                Show bar
              </label>
              <input
                className="p-input mt-2"
                value={settings.announcement.text}
                onChange={(event) => update("announcement", { ...settings.announcement, text: event.target.value })}
                placeholder="Announcement text"
              />
            </div>
            <Field label="Logo URL">
              <input className="p-input" value={settings.logo.url} onChange={(event) => update("logo", { url: event.target.value })} placeholder="https://" />
            </Field>
            <Field label="Footer tagline">
              <input
                className="p-input"
                value={settings.footer?.tagline || ""}
                onChange={(event) => update("footer", { tagline: event.target.value })}
                placeholder="One sentence about the shop"
              />
            </Field>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(
                [
                  ["background", "Background"],
                  ["text", "Text"],
                  ["accent", "Accent"],
                  ["surface", "Surface"],
                ] as const
              ).map(([key, label]) => (
                <Field key={key} label={label}>
                  <input
                    type="color"
                    className="h-9 w-full"
                    value={settings.colors[key]}
                    onChange={(event) => update("colors", { ...settings.colors, [key]: event.target.value })}
                  />
                </Field>
              ))}
            </div>
          </section>
          <section>
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">Homepage sections</h2>
            <ul className="mt-3 space-y-3">
              {settings.sections.map((section, index) => (
                <li key={section.id} className="rounded-lg border border-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-[13px] font-medium">
                      <input type="checkbox" checked={section.enabled} onChange={(event) => patchSection(index, { enabled: event.target.checked })} />
                      {section.type.replaceAll("_", " ")}
                    </label>
                    <span className="flex gap-1">
                      <button type="button" className="p-btn p-btn-secondary px-2 text-[12px]" onClick={() => moveSection(index, -1)}>
                        Up
                      </button>
                      <button type="button" className="p-btn p-btn-secondary px-2 text-[12px]" onClick={() => moveSection(index, 1)}>
                        Down
                      </button>
                    </span>
                  </div>
                  <input
                    className="p-input mt-2"
                    value={section.heading || ""}
                    placeholder="Heading"
                    onChange={(event) => patchSection(index, { heading: event.target.value })}
                  />
                  {section.type !== "product_grid" && section.type !== "featured_collection" ? (
                    <textarea
                      className="p-input mt-2 min-h-16"
                      value={section.body || ""}
                      placeholder="Body"
                      onChange={(event) => patchSection(index, { body: event.target.value })}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        </aside>
        <div className="p-card min-h-[640px] overflow-hidden bg-[#e8e8e8] p-2">
          {previewSrc ? <iframe title="Theme preview" src={previewSrc} className="h-[720px] w-full rounded bg-white" /> : <p className="p-6 text-sm text-muted">Preview unavailable.</p>}
        </div>
      </div>
    </div>
  );
}
