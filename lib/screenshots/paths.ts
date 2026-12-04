import { mkdir, rename, unlink } from "node:fs/promises";
import path from "node:path";

const ROOT = () => path.join(process.cwd(), "public", "previews");

export function pendingPreview(templateId: string) {
  const file = `${templateId}.png`;
  return {
    abs: path.join(ROOT(), "pending", file),
    url: `/previews/pending/${file}`,
    kind: "desktop-pending",
  };
}

export function approvedPreview(templateId: string) {
  const file = `${templateId}.png`;
  return {
    abs: path.join(ROOT(), "approved", file),
    url: `/previews/approved/${file}`,
    kind: "desktop",
  };
}

export async function ensurePreviewDirs() {
  await mkdir(path.join(ROOT(), "pending"), { recursive: true });
  await mkdir(path.join(ROOT(), "approved"), { recursive: true });
}

export async function promotePreviewFile(templateId: string) {
  const from = pendingPreview(templateId);
  const to = approvedPreview(templateId);
  await ensurePreviewDirs();
  try {
    await rename(from.abs, to.abs);
    return to;
  } catch {
    return null;
  }
}

export async function discardPreviewFiles(templateId: string) {
  await Promise.all([
    unlink(pendingPreview(templateId).abs).catch(() => undefined),
    unlink(approvedPreview(templateId).abs).catch(() => undefined),
  ]);
}
