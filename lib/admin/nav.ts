export type SideLink = { href: string; label: string; exact?: boolean; badge?: string };
export type SideItem = SideLink & { children?: SideLink[] };

/** Creator menu, grouped the same way as Selar’s sidebar. */
export const sideGroups: Array<{ label: string; items: SideItem[] }> = [
  {
    label: "SELL & EARN",
    items: [
  { href: "/admin", label: "Home", exact: true },
  {
    href: "/admin/products",
    label: "Products",
    exact: true,
    children: [
      { href: "/admin/products", label: "Products", exact: true },
      { href: "/admin/products/new", label: "Add Product", exact: true },
      { href: "/admin/products/featured", label: "Featured Products", exact: true },
      { href: "/admin/subscribers", label: "Subscribers" },
      { href: "/admin/collections", label: "Product Categories" },
      { href: "/admin/products/variations", label: "Variation Assets", exact: true },
      { href: "/admin/product-groups", label: "Product Groups" },
    ],
  },
  { href: "/admin/balance", label: "Wallet & Payouts" },
  {
    href: "/admin/orders",
    label: "Sales",
    exact: true,
    children: [
      { href: "/admin/orders", label: "All Sales", exact: true },
      { href: "/admin/orders/abandoned", label: "Abandoned Transactions" },
    ],
  },
  { href: "/admin/customers", label: "Customers" },
    ],
  },
  {
    label: "GROW",
    items: [
  {
    href: "/admin/marketing",
    label: "Marketing",
    badge: "New",
    exact: true,
    children: [
      { href: "/admin/discounts", label: "Coupons & Discounts" },
      { href: "/admin/marketing", label: "Email Campaign", exact: true },
      { href: "/admin/marketing/automations", label: "Automations" },
    ],
  },
  { href: "/admin/show-love", label: "Show Love" },
  { href: "/admin/refer", label: "Refer & Earn" },
  {
    href: "/admin/analytics",
    label: "Analytics",
    badge: "New",
    exact: true,
    children: [
      { href: "/admin/analytics", label: "Analytics Dashboard", exact: true },
      { href: "/admin/analytics/reports", label: "Reports" },
    ],
  },
    ],
  },
  {
    label: "STORE SETUP",
    items: [
  { href: "/admin/online-store/pages", label: "Pages" },
  { href: "/admin/settings/apps", label: "Integrations" },
  { href: "/admin/settings", label: "Settings", exact: true },
  { href: "/admin/settings/billing", label: "Plans & billing" },
    ],
  },
];

export const bottomNav: SideLink[] = [
  { href: "/admin", label: "Home", exact: true },
  { href: "/admin/orders", label: "Sales", exact: true },
  { href: "/admin/products", label: "Products", exact: true },
  { href: "/admin/balance", label: "Wallet" },
  { href: "/admin/settings", label: "Settings", exact: true },
];

export const settingsNav: Array<{ href: string; label: string; hint?: string }> = [
  { href: "/admin/settings/general", label: "Shop", hint: "Name, phone, and address" },
  { href: "/admin/settings/payments", label: "Get paid", hint: "Pay on delivery, transfer, or Paystack" },
  { href: "/admin/balance", label: "Wallet & Payouts", hint: "Pending and available from online sales" },
  { href: "/admin/settings/customer-accounts", label: "Customer accounts", hint: "Let shoppers create accounts" },
  { href: "/admin/settings/shipping", label: "Delivery", hint: "How you send orders" },
  { href: "/admin/settings/domains", label: "Shop link", hint: "Your website address" },
  { href: "/admin/settings/notifications", label: "Alerts", hint: "When a new order comes in" },
  { href: "/admin/settings/billing", label: "Plans & billing", hint: "Your Yangaa plan" },
  { href: "/admin/settings/account", label: "Delete", hint: "Remove a shop or close this login" },
];
