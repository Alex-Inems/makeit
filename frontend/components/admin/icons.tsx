import type { ReactNode } from "react";

const wrap = (d: ReactNode) => (
  <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] shrink-0 fill-current" aria-hidden>
    {d}
  </svg>
);

export const icons: Record<string, ReactNode> = {
  Home: wrap(<path d="M10 3.2 3 9v8h5v-5h4v5h5V9l-7-5.8Z" />),
  Orders: wrap(
    <>
      <path d="M4 5h12v2H4V5Zm0 4h12v2H4V9Zm0 4h8v2H4v-2Z" />
    </>,
  ),
  Products: wrap(<path d="M3.5 4.5h5v5h-5v-5Zm8 0h5v5h-5v-5Zm-8 8h5v5h-5v-5Zm8 0h5v5h-5v-5Z" />),
  Customers: wrap(
    <path d="M10 9a3 3 0 1 0-.001-6.001A3 3 0 0 0 10 9Zm-7 8c0-3.3 3.1-5 7-5s7 1.7 7 5v1H3v-1Z" />,
  ),
  Marketing: wrap(<path d="M3 5.5v9l14-4.5L3 5.5Zm6 3.2a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Z" />),
  Discounts: wrap(<path d="M10 2 3 8.2V17h8.8L17 10 10 2ZM8 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />),
  Content: wrap(<path d="M5 3h10v2H5V3Zm0 4h10v10H5V7Zm2 2v6h6V9H7Z" />),
  Markets: wrap(
    <path d="M10 2a8 8 0 1 0 .001 16.001A8 8 0 0 0 10 2Zm0 2c1.7 0 3.2 2.3 3.2 6S11.7 16 10 16 6.8 13.7 6.8 10 8.3 4 10 4Zm-6.2 6c0-1.4 2.8-3.2 6.2-3.2S16.2 8.6 16.2 10 13.4 13.2 10 13.2 3.8 11.4 3.8 10Z" />,
  ),
  Analytics: wrap(<path d="M3 15h2V8H3v7Zm4 0h2V4H7v11Zm4 0h2V6h-2v9Zm4 0h2v-5h-2v5Z" />),
  "Online Store": wrap(
    <path d="M4 7h12l-1.2 8H5.2L4 7Zm8-3H8l-1 2h6l-1-2Z" />,
  ),
  Website: wrap(
    <path d="M4 7h12l-1.2 8H5.2L4 7Zm8-3H8l-1 2h6l-1-2Z" />,
  ),
  "Point of Sale": wrap(
    <path d="M5 4h10v9H5V4Zm2 2v5h6V6H7Zm-2 10h10v2H5v-2Z" />,
  ),
  "In person": wrap(
    <path d="M5 4h10v9H5V4Zm2 2v5h6V6H7Zm-2 10h10v2H5v-2Z" />,
  ),
  Apps: wrap(<path d="M3 3h6v6H3V3Zm8 0h6v6h-6V3ZM3 11h6v6H3v-6Zm8 2h2v2h-2v-2Zm4 0h2v2h-2v-2Zm-4 4h2v2h-2v-2Zm4 0h2v2h-2v-2Z" />),
  "Get paid": wrap(<path d="M3 6h14v10H3V6Zm2 2v6h10V8H5Zm2 2h6v2H7v-2Z" />),
  Wallet: wrap(<path d="M3 5h14v11H3V5Zm2 2v7h10V7H5Zm7 2.2h3v2.6h-3V9.2Z" />),
  Sales: wrap(
    <>
      <path d="M4 5h12v2H4V5Zm0 4h12v2H4V9Zm0 4h8v2H4v-2Z" />
    </>,
  ),
  Settings: wrap(
    <path d="M10 7.2A2.8 2.8 0 1 0 10 12.8 2.8 2.8 0 0 0 10 7.2ZM8.2 2h3.6l.5 2.2 2-.9 1.8 1.8-.9 2 2.2.5v3.6l-2.2.5.9 2-1.8 1.8-2-.9-.5 2.2H8.2l-.5-2.2-2 .9-1.8-1.8.9-2L2.6 11.8V8.2l2.2-.5-.9-2L5.7 3.9l2 .9L8.2 2Z" />,
  ),
  Profile: wrap(
    <path d="M10 9a3 3 0 1 0-.001-6.001A3 3 0 0 0 10 9Zm-7 8c0-3.3 3.1-5 7-5s7 1.7 7 5v1H3v-1Z" />,
  ),
};

export function MakeitMark({ fill: _fill = "#1E40AF" }: { fill?: string }) {
  return <img src="/yangaa-logo.png" alt="" className="h-8 w-8" />;
}

export function BagLogo() {
  return <MakeitMark />;
}

export function SearchIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden>
      <path d="M8.5 3a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Zm0 1.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM14.2 13.1l2.5 2.5-.7.7-2.5-2.5.7-.7Z" />
    </svg>
  );
}

export function Chevron({ open }: { open?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-3 w-3 fill-current transition ${open ? "rotate-90" : ""}`} aria-hidden>
      <path d="M7 5l6 5-6 5V5Z" />
    </svg>
  );
}

export function MenuIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5 fill-current" aria-hidden>
      <path d="M3 5h14v1.6H3V5Zm0 4.2h14v1.6H3V9.2Zm0 4.2h14V15H3v-1.6Z" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5 fill-current" aria-hidden>
      <path d="M5.2 4.1 10 8.9l4.8-4.8 1.1 1.1L11.1 10l4.8 4.8-1.1 1.1L10 11.1l-4.8 4.8-1.1-1.1L8.9 10 4.1 5.2l1.1-1.1Z" />
    </svg>
  );
}

export function BellIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5 fill-current" aria-hidden>
      <path d="M10 2.2A4.4 4.4 0 0 0 5.6 6.6v2.1c0 .7-.3 1.4-.8 1.9L3.6 12h12.8l-1.2-1.4a2.6 2.6 0 0 1-.8-1.9V6.6A4.4 4.4 0 0 0 10 2.2ZM8 15.2a2 2 0 0 0 4 0H8Z" />
    </svg>
  );
}
