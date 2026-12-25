export type HomeVideo =
  | { kind: "youtube"; src: string; poster: string }
  | { kind: "vimeo"; src: string; poster: string }
  | { kind: "file"; src: string; poster: string };

function youtubePoster(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function parseHomeVideo(value?: string | null): HomeVideo | null {
  const raw = (value || "").trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}`, poster: youtubePoster(id) } : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const parts = url.pathname.split("/").filter(Boolean);
      const id = url.searchParams.get("v") || (parts[0] === "embed" || parts[0] === "shorts" ? parts[1] : parts.pop());
      return id && id !== "embed" && id !== "watch" && id !== "shorts"
        ? { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}`, poster: youtubePoster(id) }
        : null;
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id ? { kind: "vimeo", src: `https://player.vimeo.com/video/${id}`, poster: "" } : null;
    }
    return { kind: "file", src: url.toString(), poster: "" };
  } catch {
    return null;
  }
}

export function videoPlaybackSrc(video: HomeVideo, filePlayUrl: string) {
  if (video.kind === "file") return filePlayUrl;
  const url = new URL(video.src);
  url.searchParams.set("autoplay", "1");
  if (video.kind === "youtube") {
    url.searchParams.set("modestbranding", "1");
    url.searchParams.set("rel", "0");
    url.searchParams.set("playsinline", "1");
    url.searchParams.set("controls", "1");
    url.searchParams.set("disablekb", "1");
    url.searchParams.set("iv_load_policy", "3");
    return url.toString();
  }
  url.searchParams.set("title", "0");
  url.searchParams.set("byline", "0");
  url.searchParams.set("portrait", "0");
  url.searchParams.set("dnt", "1");
  url.searchParams.set("download", "0");
  url.searchParams.set("pip", "0");
  return url.toString();
}
