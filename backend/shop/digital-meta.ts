/** Pure digital-product helpers — safe for tests and client imports. */

const DIGITAL_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/zip": "zip",
  "application/x-zip-compressed": "zip",
  "application/epub+zip": "epub",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "text/plain": "txt",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "video/mp4": "mp4",
};

export function digitalExt(type: string, name = "") {
  if (DIGITAL_TYPES[type]) return DIGITAL_TYPES[type];
  const fromName = name.split(".").pop()?.toLowerCase() || "";
  if (["pdf", "zip", "epub", "doc", "docx", "xls", "xlsx", "txt", "mp3", "m4a", "mp4"].includes(fromName)) {
    return fromName;
  }
  return "";
}

export function isDigitalProductRow(product: { is_digital?: boolean | null } | null | undefined) {
  return Boolean(product?.is_digital);
}

export function hasDigitalFile(product: {
  digital_storage_path?: string | null;
  digital_filename?: string | null;
} | null | undefined) {
  return Boolean(product?.digital_storage_path && product?.digital_filename);
}

/** Public fields only — never expose storage paths to the storefront. */
export function publicDigitalMeta(product: {
  is_digital?: boolean | null;
  digital_filename?: string | null;
  digital_content_type?: string | null;
  digital_size_bytes?: number | null;
} | null | undefined) {
  if (!product?.is_digital) return { is_digital: false as const };
  return {
    is_digital: true as const,
    digital_filename: product.digital_filename || null,
    digital_content_type: product.digital_content_type || null,
    digital_size_bytes: product.digital_size_bytes ?? null,
    has_file: Boolean(product.digital_filename),
  };
}
