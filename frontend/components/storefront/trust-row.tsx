import { checkoutMethods, normalizeMethod, paymentLabel, type PaymentMethodId } from "@/lib/shop/payments";
import type { StoreBrand } from "@/lib/storefront/model";

export function TrustRow({ brand }: { brand: StoreBrand }) {
  const methods = checkoutMethods(
    (brand.payments || []).map(normalizeMethod).filter(Boolean) as PaymentMethodId[],
    brand.pay,
  ).map(paymentLabel);
  const payDetail = methods.length ? methods.slice(0, 2).join(" · ") : "Shop with confidence";
  const support = brand.phone ? "Chat with the store" : "Message the store";

  const items = [
    { title: "Fast Delivery", detail: brand.city ? `From ${brand.city}` : "Arranged for your order", icon: <TruckIcon /> },
    { title: "Secure Payments", detail: payDetail, icon: <ShieldIcon /> },
    { title: "24/7 Support", detail: support, icon: <SupportIcon /> },
    { title: "Easy Returns", detail: "Within 14 days", icon: <ReturnIcon /> },
  ];

  return (
    <ul className="sf-perks">
      {items.map((item) => (
        <li key={item.title}>
          <span className="sf-perks-icon" aria-hidden="true">
            {item.icon}
          </span>
          <span>
            <strong>{item.title}</strong>
            <span>{item.detail}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 7.5h10v8H3v-8Zm10 3h4.2L20 13.2V15.5h-7V10.5ZM7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"
      />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3.5 19 6.2v5.3c0 4.2-2.8 7.2-7 8.9-4.2-1.7-7-4.7-7-8.9V6.2L12 3.5Z"
      />
      <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="m8.8 12 2.1 2.1 4.3-4.4" />
    </svg>
  );
}

function SupportIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 13.5v-1a7.5 7.5 0 0 1 15 0v1M4.5 13.5h2.2a1 1 0 0 1 1 1v2.2a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1v-3.2Zm15 0h-2.2a1 1 0 0 0-1 1v2.2a1 1 0 0 0 1 1h1.2a1 1 0 0 0 1-1v-3.2Z"
      />
    </svg>
  );
}

function ReturnIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 8.5h11a4 4 0 1 1 0 8H9M4.5 8.5 8 5M4.5 8.5 8 12"
      />
    </svg>
  );
}
