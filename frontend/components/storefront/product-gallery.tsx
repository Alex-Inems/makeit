"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/storefront/defaults";
import { isVideoMedia, type StoreMedia } from "@/lib/storefront/model";
import { ProductImage, ProductPlaceholder } from "./placeholder";

export function ProductGallery({
  media,
  title,
  savedMediaIds,
  onToggleSaveMedia,
}: {
  media: StoreMedia[];
  title: string;
  savedMediaIds?: string[];
  onToggleSaveMedia?: (mediaId: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const items = media.filter((item) => item.src);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    function onScroll() {
      if (!node) return;
      const width = node.clientWidth || 1;
      setActive(Math.round(node.scrollLeft / width));
    }
    node.addEventListener("scroll", onScroll, { passive: true });
    return () => node.removeEventListener("scroll", onScroll);
  }, [items.length]);

  useEffect(() => {
    if (items.length < 2 || lightbox != null || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      const node = scroller.current;
      if (!node) return;
      const videos = [...node.querySelectorAll("video")];
      if (videos.some((video) => !video.paused && !video.ended)) return;
      videos.forEach((video) => video.pause());
      setActive((current) => {
        const next = (current + 1) % items.length;
        node.scrollTo({ left: next * node.clientWidth, behavior: "smooth" });
        return next;
      });
    }, 2800);
    return () => window.clearInterval(timer);
  }, [items.length, lightbox]);

  function goTo(index: number) {
    const node = scroller.current;
    if (!node) return;
    node.scrollTo({ left: index * node.clientWidth, behavior: "smooth" });
    setActive(index);
  }

  if (!items.length) {
    return (
      <div className="sf-gallery-wrap">
        <div className="sf-gallery" aria-label="Product images">
          <div className="sf-gallery-slide">
            <ProductPlaceholder label="Product image placeholder" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sf-gallery-wrap">
      <div className="sf-gallery" ref={scroller} aria-label="Product images">
        {items.map((item, index) =>
          isVideoMedia(item) ? (
            <div className="sf-gallery-slide" key={item.id || `${item.src}-${index}`}>
              <video src={item.src || ""} controls playsInline preload="metadata" />
            </div>
          ) : (
            <button
              type="button"
              className="sf-gallery-slide"
              key={item.id || `${item.src}-${index}`}
              onClick={() => setLightbox(index)}
              aria-label={`View image ${index + 1} larger`}
            >
              <ProductImage src={item.src} alt={item.alt || title} lazy={index > 0} priority={index === 0} />
            </button>
          ),
        )}
      </div>

      {items.length > 1 ? (
        <>
          <div className="sf-gallery-dots" role="tablist" aria-label="Image position">
            {items.map((item, index) => (
              <button
                key={item.id || `dot-${index}`}
                type="button"
                role="tab"
                aria-selected={active === index}
                className={`sf-gallery-dot${active === index ? " is-active" : ""}`}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
          <div className="sf-gallery-thumbs" aria-label="Product image thumbnails">
            {items.map((item, index) => (
              <button
                key={item.id || `thumb-${index}`}
                type="button"
                className={`sf-gallery-thumb${active === index ? " is-active" : ""}`}
                onClick={() => goTo(index)}
                aria-label={`Show image ${index + 1}`}
              >
                {isVideoMedia(item) ? <video src={item.src || ""} muted playsInline preload="metadata" /> : <ProductImage src={item.src} alt="" lazy />}
              </button>
            ))}
          </div>
        </>
      ) : null}

      {lightbox != null ? (
        <div className="sf-lightbox" role="dialog" aria-modal="true" aria-label="Image viewer">
          <button type="button" className="sf-lightbox-close" onClick={() => setLightbox(null)} aria-label="Close">
            Close
          </button>
          <div className="sf-lightbox-stage">
            {items[lightbox] && isVideoMedia(items[lightbox]) ? (
              <video src={items[lightbox]?.src || ""} controls autoPlay playsInline />
            ) : (
              <ProductImage src={items[lightbox]?.src} alt={items[lightbox]?.alt || title} priority />
            )}
          </div>
          <div className="sf-lightbox-bar">
            {items.length > 1 ? (
              <>
                <button
                  type="button"
                  className="sf-btn-secondary sf-lightbox-nav"
                  onClick={() => setLightbox((current) => ((current ?? 0) - 1 + items.length) % items.length)}
                >
                  Prev
                </button>
                <span className="sf-meta">
                  {lightbox + 1} / {items.length}
                </span>
                <button
                  type="button"
                  className="sf-btn-secondary sf-lightbox-nav"
                  onClick={() => setLightbox((current) => ((current ?? 0) + 1) % items.length)}
                >
                  Next
                </button>
              </>
            ) : (
              <span className="sf-meta">1 / 1</span>
            )}
            {items[lightbox]?.id && onToggleSaveMedia ? (
              <button
                type="button"
                className={`sf-btn-secondary${savedMediaIds?.includes(items[lightbox].id as string) ? " is-on" : ""}`}
                onClick={() => onToggleSaveMedia(items[lightbox].id as string)}
              >
                {savedMediaIds?.includes(items[lightbox].id as string) ? "Saved image" : "Save image"}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
