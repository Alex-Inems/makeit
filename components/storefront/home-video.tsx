"use client";

import { useState } from "react";
import { storeApiUrl } from "@/lib/storefront/client";
import { parseHomeVideo, videoPlaybackSrc } from "@/lib/storefront/video";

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

  const src = videoPlaybackSrc(video, storeApiUrl("/api/shop/home-video"));

  return (
    <section className="sf-video is-playing" aria-label="Store video">
      {video.kind === "file" ? (
        <video
          src={src}
          controls
          autoPlay
          playsInline
          preload="metadata"
          controlsList="nodownload noremoteplayback noplaybackrate"
          disablePictureInPicture
          onContextMenu={(event) => event.preventDefault()}
        />
      ) : (
        <iframe
          src={src}
          title="Store video"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
    </section>
  );
}
