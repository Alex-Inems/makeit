"use client";

import { useState } from "react";
import { parseHomeVideo } from "@/lib/storefront/video";

export function HomeVideo({ url, poster }: { url?: string | null; poster?: string | null }) {
  const video = parseHomeVideo(url);
  const [playing, setPlaying] = useState(false);
  if (!video) return null;
  const preview = (poster || video.poster || "").trim();

  if (!playing) {
    return (
      <section className="sf-video" aria-label="Store video">
        <button type="button" className="sf-video-play" onClick={() => setPlaying(true)}>
          {preview ? <img src={preview} alt="" /> : <span className="sf-video-fallback" />}
          <span className="sf-video-btn" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28">
              <path fill="currentColor" d="M8 5.5v13l11-6.5L8 5.5Z" />
            </svg>
          </span>
          <span className="sf-sr-only">Play video</span>
        </button>
      </section>
    );
  }

  return (
    <section className="sf-video is-playing" aria-label="Store video">
      {video.kind === "file" ? (
        <video controls autoPlay playsInline preload="metadata">
          <source src={video.src} />
        </video>
      ) : (
        <iframe
          src={`${video.src}${video.src.includes("?") ? "&" : "?"}autoplay=1`}
          title="Store video"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}
    </section>
  );
}
