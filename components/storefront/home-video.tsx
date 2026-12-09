"use client";

import { parseHomeVideo } from "@/lib/storefront/video";

export function HomeVideo({ url }: { url?: string | null }) {
  const video = parseHomeVideo(url);
  if (!video) return null;
  return (
    <section className="sf-video" aria-label="Store video">
      {video.kind === "file" ? (
        <video controls preload="none" playsInline>
          <source src={video.src} />
        </video>
      ) : (
        <iframe
          src={video.src}
          title="Store video"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}
    </section>
  );
}
