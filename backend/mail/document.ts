const LOGO = "https://www.yangaa.store/yangaa-logo.png";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function linkify(escaped: string) {
  return escaped.replace(/https?:\/\/[^\s<]+/g, (url) => `<a href="${url}" style="color:#ff751f">${url}</a>`);
}

export function mailDocument(title: string, paragraphs: string[]) {
  const body = paragraphs.map((line) => `<p style="margin:0 0 14px">${linkify(escapeHtml(line))}</p>`).join("");
  const text = ["Yangaa", title, ...paragraphs].join("\n\n");
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f4f1ec;padding:24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px">
<tr><td style="padding:28px 28px 4px"><img src="${LOGO}" width="72" height="72" alt="Yangaa" style="display:block;border:0;border-radius:14px;background:#ff751f" /></td></tr>
<tr><td style="padding:12px 28px 28px;font-family:Georgia,serif;color:#171c27;line-height:1.5">
<h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(title)}</h1>
${body}
</td></tr>
</table>
</body></html>`;
  return { html, text };
}
