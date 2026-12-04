#!/usr/bin/env node
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const XAI_IMAGES_URL = "https://api.x.ai/v1/images/generations";
const XAI_MODELS_URL = "https://api.x.ai/v1/models";
const DEFAULT_MODEL = "grok-imagine-image-2.0";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = process.env.WORKSPACE_FOLDER || path.resolve(HERE, "..");

const ASPECT_RATIOS = [
  "1:1",
  "3:4",
  "4:3",
  "9:16",
  "16:9",
  "2:3",
  "3:2",
  "9:19.5",
  "19.5:9",
  "9:20",
  "20:9",
  "1:2",
  "2:1",
  "21:9",
  "5:2",
  "auto",
];

async function loadEnvFiles() {
  if (process.env.XAI_API_KEY) return;
  for (const dir of [PROJECT_ROOT, process.cwd(), HERE]) {
    for (const name of [".env.local", ".env"]) {
      try {
        const text = await readFile(path.join(dir, name), "utf8");
        for (const raw of text.split(/\r?\n/)) {
          const line = raw.trim();
          if (!line || line.startsWith("#")) continue;
          const eq = line.indexOf("=");
          if (eq <= 0) continue;
          const key = line.slice(0, eq).trim();
          let value = line.slice(eq + 1).trim();
          if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
          ) {
            value = value.slice(1, -1);
          }
          if (!process.env[key]) process.env[key] = value;
        }
      } catch {
        // File is optional; Cursor also injects env via mcp.json envFile.
      }
    }
  }
}

function requireApiKey() {
  const key = process.env.XAI_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "XAI_API_KEY is missing. Put it in .env.local or the MCP server env.",
    );
  }
  return key;
}

function slugify(prompt) {
  const slug = prompt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "image";
}

function extensionFor(mimeType) {
  if (mimeType?.includes("png")) return "png";
  if (mimeType?.includes("webp")) return "webp";
  return "jpg";
}

async function xaiFetch(url, init) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${requireApiKey()}`,
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`xAI returned non-JSON (${res.status}): ${text.slice(0, 400)}`);
  }
  if (!res.ok) {
    const message =
      json.error?.message || json.message || text.slice(0, 400) || res.statusText;
    throw new Error(`xAI request failed (${res.status}): ${message}`);
  }
  return json;
}

async function generateImages({
  prompt,
  n,
  aspect_ratio,
  resolution,
  quality,
  model,
}) {
  const body = {
    model: model || DEFAULT_MODEL,
    prompt,
    n: n ?? 1,
    response_format: "b64_json",
  };
  if (aspect_ratio) body.aspect_ratio = aspect_ratio;
  if (resolution) body.resolution = resolution;
  if (quality) body.quality = quality;

  return xaiFetch(XAI_IMAGES_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function saveImages(prompt, images) {
  const outDir = path.join(PROJECT_ROOT, "generated");
  await mkdir(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const base = slugify(prompt);
  const saved = [];

  for (const [index, image] of images.entries()) {
    const mimeType = image.mime_type || "image/jpeg";
    const b64 = image.b64_json;
    if (!b64) continue;
    const filename = `${stamp}-${base}${images.length > 1 ? `-${index + 1}` : ""}.${extensionFor(mimeType)}`;
    const filePath = path.join(outDir, filename);
    await writeFile(filePath, Buffer.from(b64, "base64"));
    saved.push({ path: filePath, mimeType, b64 });
  }

  return saved;
}

const server = new McpServer({
  name: "xai-image",
  version: "1.0.0",
});

server.registerTool(
  "generate_image",
  {
    title: "Generate Image (xAI)",
    description:
      "Generate an image with xAI Grok Imagine via POST https://api.x.ai/v1/images/generations. Saves files under generated/ and returns them to chat.",
    inputSchema: {
      prompt: z.string().min(1).describe("Text prompt describing the image to generate"),
      n: z
        .number()
        .int()
        .min(1)
        .max(10)
        .optional()
        .describe("Number of images to generate (1-10). Defaults to 1."),
      aspect_ratio: z
        .enum(ASPECT_RATIOS)
        .optional()
        .describe("Output aspect ratio. Defaults to auto."),
      resolution: z
        .enum(["1k", "2k"])
        .optional()
        .describe("Output resolution. Defaults to 1k."),
      quality: z
        .enum(["low", "medium", "auto"])
        .optional()
        .describe("Generation quality. Defaults to auto (currently low for generation)."),
      model: z
        .string()
        .optional()
        .describe(`Image model id. Defaults to ${DEFAULT_MODEL}.`),
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      openWorldHint: true,
    },
  },
  async ({ prompt, n, aspect_ratio, resolution, quality, model }) => {
    try {
      const json = await generateImages({
        prompt,
        n,
        aspect_ratio,
        resolution,
        quality,
        model,
      });
      const images = Array.isArray(json.data) ? json.data : [];
      if (images.length === 0) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `xAI returned no images. Raw response: ${JSON.stringify(json).slice(0, 500)}`,
            },
          ],
        };
      }

      const saved = await saveImages(prompt, images);
      const usedModel = json.model || model || DEFAULT_MODEL;
      const summary = [
        `Generated ${saved.length} image(s) with ${usedModel}.`,
        ...saved.map((file, i) => `${i + 1}. ${file.path}`),
      ].join("\n");

      return {
        content: [
          { type: "text", text: summary },
          ...saved.map((file) => ({
            type: "image",
            data: file.b64,
            mimeType: file.mimeType,
          })),
        ],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        isError: true,
        content: [{ type: "text", text: message }],
      };
    }
  },
);

async function check() {
  await loadEnvFiles();
  const json = await xaiFetch(XAI_MODELS_URL);
  const ids = (json.data || []).map((item) => item.id);
  const imageModels = ids.filter((id) => /image|imagine/i.test(id));
  console.error(
    JSON.stringify(
      {
        ok: true,
        hasKey: true,
        imageModels,
      },
      null,
      2,
    ),
  );
}

async function generateCli() {
  const generateAt = process.argv.indexOf("--generate");
  const prompt =
    process.argv
      .slice(generateAt + 1)
      .join(" ")
      .trim() || "A simple red apple on a white table, studio lighting";
  const json = await generateImages({
    prompt,
    n: 1,
    quality: "low",
    resolution: "1k",
  });
  const saved = await saveImages(prompt, json.data ?? []);
  console.error(
    JSON.stringify(
      {
        ok: saved.length > 0,
        model: json.model || DEFAULT_MODEL,
        files: saved.map((file) => file.path),
      },
      null,
      2,
    ),
  );
}

async function main() {
  await loadEnvFiles();
  if (process.argv.includes("--check")) {
    await check();
    return;
  }
  if (process.argv.includes("--generate")) {
    await generateCli();
    return;
  }
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
