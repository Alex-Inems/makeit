import { describe, expect, it } from "vitest";
import { parseHomeVideo, videoPlaybackSrc } from "./video";

describe("homepage video", () => {
  it("returns null for empty or unsafe URLs", () => {
    expect(parseHomeVideo("")).toBeNull();
    expect(parseHomeVideo("javascript:alert(1)")).toBeNull();
  });

  it("embeds YouTube without loading the file until play", () => {
    const video = parseHomeVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(video?.kind).toBe("youtube");
    expect(video?.src).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(video?.poster).toContain("hqdefault.jpg");
  });

  it("points file playback at the stream URL, not a download", () => {
    const video = parseHomeVideo("https://cdn.example/promo.mp4");
    expect(video?.kind).toBe("file");
    expect(videoPlaybackSrc(video!, "/api/shop/home-video")).toBe("/api/shop/home-video");
  });
});
