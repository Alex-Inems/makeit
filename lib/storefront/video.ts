export type HomeVideo =
  | { kind: "youtube"; src: string }
  | { kind: "vimeo"; src: string }
  | { kind: "file"; src: string };

export function parseHomeVideo(value?: string | null): HomeVideo | null {
  const raw = (value || "").trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const parts = url.pathname.split("/").filter(Boolean);
      const id = url.searchParams.get("v") || (parts[0] === "embed" || parts[0] === "shorts" ? parts[1] : parts.pop());
      return id && id !== "embed" && id !== "watch" && id !== "shorts" ? { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id ? { kind: "vimeo", src: `https://player.vimeo.com/video/${id}` } : null;
    }
    if (/\.(mp4|webm)(\?|$)/i.test(url.pathname)) return { kind: "file", src: url.toString() };
    return { kind: "file", src: url.toString() };
  } catch {
    return null;
  }
}
