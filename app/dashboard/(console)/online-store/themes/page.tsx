"use client";

import { Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ThemeThumb } from "@/components/admin/theme-thumb";
import { Badge, Button, Card, PageHeader } from "@/components/admin/ui";
import { readJson } from "@/lib/http/json";
import { storefrontPath } from "@/lib/shop/url";
import { THEME_PRESETS, type ShopTheme, type ThemePresetId } from "@/lib/themes/presets";

type Payload = {
  themes: ShopTheme[];
  presets: Array<{ id: ThemePresetId; name: string; description: string }>;
  currentId: string | null;
  shop?: { name?: string; shop_domain?: string; primary_domain?: string | null };
  error?: string;
};

export default function ThemesPage() {
  return (
    <Suspense fallback={<div className="min-h-40" />}>
      <ThemesBody />
    </Suspense>
  );
}

function ThemesBody() {
  const [data, setData] = useState<Payload>({ themes: [], presets: [], currentId: null });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const json = await fetch("/api/shop/themes").then((res) => readJson(res, { themes: [], presets: [], currentId: null } as Payload));
    setData(json);
    if (json.error) setError(json.error);
  }

  useEffect(() => {
    void load();
  }, []);

  const current = data.themes.find((theme) => theme.role === "main") ?? data.themes[0];
  const installed = data.themes.filter((theme) => theme.id !== current?.id);
  const previewHref = data.shop ? storefrontPath(data.shop) : "/store";

  async function act(action: "add" | "publish", preset?: ThemePresetId, id?: string) {
    setBusy(id || preset || action);
    setError("");
    const res = await fetch("/api/shop/themes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, preset, id }),
    });
    const json = await readJson(res, { error: "Could not update theme" });
    setBusy("");
    if (!res.ok) {
      setError(json.error || "Could not update theme");
      return;
    }
    await load();
  }

  return (
    <div>
      <PageHeader title="Themes" subtitle="Choose a look for your online store, then customize colors and homepage sections." />
      {error ? <p className="mb-4 text-[13px] text-[#8e0b21]">{error}</p> : null}
      {current ? (
        <Card className="p-5">
          <p className="text-[12px] font-medium uppercase tracking-wide text-muted">Current theme</p>
          <div className="mt-4 grid gap-6 md:grid-cols-[280px_1fr]">
            <ThemeThumb preset={current.preset} className="h-[180px] rounded-lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] font-semibold">{current.name}</h2>
                <Badge tone="success">Live</Badge>
              </div>
              <p className="mt-1 text-[13px] text-muted">{THEME_PRESETS.find((preset) => preset.id === current.preset)?.description}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button href={`/dashboard/online-store/themes/${current.id}/customize`}>Customize</Button>
                <a href={previewHref} target="_blank" rel="noreferrer" className="p-btn p-btn-secondary">
                  Preview
                </a>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="p-6 text-sm text-muted">No theme yet. Add one from the library below.</Card>
      )}

      {installed.length ? (
        <div className="mt-8">
          <h2 className="text-[16px] font-semibold">Installed</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {installed.map((theme) => (
              <ThemeCard
                key={theme.id}
                title={theme.name}
                description={THEME_PRESETS.find((preset) => preset.id === theme.preset)?.description || ""}
                preset={theme.preset}
                actions={
                  <>
                    <Button href={`/dashboard/online-store/themes/${theme.id}/customize`} variant="secondary">
                      Customize
                    </Button>
                    <Button onClick={() => void act("publish", undefined, theme.id)} disabled={busy === theme.id}>
                      Publish
                    </Button>
                  </>
                }
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-8">
        <h2 className="text-[16px] font-semibold">Theme library</h2>
        <p className="mt-1 text-[13px] text-muted">Yangaa presets. Add a look, customize it, then publish when you are ready.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {THEME_PRESETS.map((preset) => {
            const installedTheme = data.themes.find((theme) => theme.preset === preset.id);
            return (
              <ThemeCard
                key={preset.id}
                title={preset.name}
                description={preset.description}
                preset={preset.id}
                actions={
                  installedTheme ? (
                    <>
                      <Button href={`/dashboard/online-store/themes/${installedTheme.id}/customize`} variant="secondary">
                        Customize
                      </Button>
                      {installedTheme.role === "main" ? (
                        <Badge tone="success">Live</Badge>
                      ) : (
                        <Button onClick={() => void act("publish", undefined, installedTheme.id)} disabled={busy === installedTheme.id}>
                          Publish
                        </Button>
                      )}
                    </>
                  ) : (
                    <Button onClick={() => void act("add", preset.id)} disabled={busy === preset.id}>
                      Add
                    </Button>
                  )
                }
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ThemeCard({
  title,
  description,
  preset,
  actions,
}: {
  title: string;
  description: string;
  preset: ThemePresetId | string;
  actions: ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <ThemeThumb preset={preset} className="h-[140px]" />
      <div className="p-4">
        <h3 className="text-[15px] font-semibold">{title}</h3>
        <p className="mt-1 text-[13px] text-muted">{description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">{actions}</div>
      </div>
    </Card>
  );
}
