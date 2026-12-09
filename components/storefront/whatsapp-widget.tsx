"use client";

import { validPhone, whatsappHref } from "@/lib/storefront/model";

export function WhatsAppWidget({ phone, storeName }: { phone?: string | null; storeName: string }) {
  if (!validPhone(phone || "")) return null;
  const href = whatsappHref(phone, `Hello, I want to order from ${storeName}`);
  if (!href) return null;
  return (
    <a className="sf-wa-widget" href={href} target="_blank" rel="noopener noreferrer" aria-label={`Chat with ${storeName} on WhatsApp`}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.45 1.35 4.95L2 22l5.38-1.4a10.1 10.1 0 0 0 4.66 1.12h.01c5.46 0 9.89-4.4 9.89-9.84C21.94 6.4 17.5 2 12.04 2Zm5.75 14.16c-.24.68-1.4 1.3-1.94 1.38-.5.07-1.12.1-1.81-.11-.42-.13-.95-.31-1.64-.61-2.89-1.25-4.77-4.16-4.92-4.35-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.78-.36h.56c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.2-.14.31-.28.48-.14.16-.3.36-.42.49-.14.14-.29.29-.12.56.16.27.73 1.2 1.56 1.95 1.08.96 1.98 1.26 2.26 1.4.27.14.43.12.59-.07.16-.2.68-.79.86-1.06.18-.27.36-.22.61-.13.24.09 1.54.73 1.8.86.27.14.44.2.51.31.07.1.07.62-.17 1.3Z"
        />
      </svg>
    </a>
  );
}
