const ORIGIN = "https://www.yangaa.store";

export function withTracking(html: string, messageId: string) {
  const tracked = html.replace(/href="(https?:\/\/[^"]+)"/g, (_match, url: string) => {
    if (url.includes("/api/mail/click") || url.includes("/api/mail/open")) return `href="${url}"`;
    const token = Buffer.from(url, "utf8").toString("base64url");
    return `href="${ORIGIN}/api/mail/click?m=${encodeURIComponent(messageId)}&u=${token}"`;
  });
  const pixel = `<img src="${ORIGIN}/api/mail/open?m=${encodeURIComponent(messageId)}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;opacity:0" />`;
  if (tracked.includes("</body>")) return tracked.replace("</body>", `${pixel}</body>`);
  return `${tracked}${pixel}`;
}

export function destinationFromToken(token: string) {
  try {
    const url = Buffer.from(token, "base64url").toString("utf8");
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
