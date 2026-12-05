import { xaiApiKey } from "@/lib/env";

const XAI_URL = "https://api.x.ai/v1";

export function hasXai() {
  return Boolean(xaiApiKey());
}

export async function grokJson<T>(system: string, user: string): Promise<T> {
  const key = xaiApiKey();
  if (!key) throw new Error("XAI_API_KEY is not set");
  const models = [{ id: "grok-3", timeoutMs: 14000 }];
  let last = "Grok request failed";
  for (const model of models) {
    try {
      const res = await Promise.race([
        fetch(`${XAI_URL}/chat/completions`, {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: model.id,
            temperature: 0.7,
            stream: false,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: system },
              { role: "user", content: user },
            ],
          }),
          signal: AbortSignal.timeout(model.timeoutMs),
        }),
        new Promise<Response>((_, reject) => {
          setTimeout(() => reject(new Error(`${model.id} timeout`)), model.timeoutMs + 500);
        }),
      ]);
      const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }>; error?: { message?: string } };
      if (!res.ok) {
        last = json.error?.message || `${model.id} ${res.status}`;
        continue;
      }
      const raw = json.choices?.[0]?.message?.content || "";
      return JSON.parse(stripFence(raw)) as T;
    } catch (error) {
      last = error instanceof Error ? error.message : last;
    }
  }
  throw new Error(last);
}

export async function grokImage(prompt: string, timeoutMs = 14000, aspectRatio = "3:4") {
  const key = xaiApiKey();
  if (!key) return "";
  const res = await fetch(`${XAI_URL}/images/generations`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "grok-imagine-image-2.0",
      prompt,
      n: 1,
      aspect_ratio: aspectRatio,
      quality: "low",
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const json = (await res.json()) as { data?: Array<{ url?: string; b64_json?: string }>; error?: { message?: string } };
  if (!res.ok) throw new Error(json.error?.message || `image ${res.status}`);
  return json.data?.[0]?.url || json.data?.[0]?.b64_json || "";
}

function stripFence(value: string) {
  const trimmed = value.trim();
  const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (match?.[1] || trimmed).trim();
}
