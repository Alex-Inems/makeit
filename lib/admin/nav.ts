export type NavChild = { href: string; label: string; hint?: string };
export type NavItem = { href: string; label: string; exact?: boolean };

export const adminNav: NavItem[] = [
  { href: "/admin", label: "Home", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/collections", label: "Categories" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/online-store", label: "Website" },
  { href: "/admin/settings", label: "Settings" },
];

export const bottomNav: NavItem[] = [
  { href: "/admin", label: "Home", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/settings", label: "Settings" },
];

export const settingsNav: NavChild[] = [
  { href: "/admin/settings/general", label: "Shop", hint: "Name, phone, and address" },
  { href: "/admin/settings/payments", label: "Get paid", hint: "Pay on delivery, transfer, or Paystack" },
  { href: "/admin/balance", label: "Balance", hint: "Pending and available from online sales" },
  { href: "/admin/settings/customer-accounts", label: "Customer accounts", hint: "Let shoppers create accounts" },
  { href: "/admin/settings/shipping", label: "Delivery", hint: "How you send orders" },
  { href: "/admin/settings/domains", label: "Shop link", hint: "Your website address" },
  { href: "/admin/settings/notifications", label: "Alerts", hint: "When a new order comes in" },
  { href: "/admin/settings/account", label: "Delete store or account", hint: "Remove this shop or close your login" },
];
