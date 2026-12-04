export type NavChild = { href: string; label: string };
export type NavItem = { href: string; label: string; children?: NavChild[] };

export const adminNav: NavItem[] = [
  { href: "/admin", label: "Home" },
  {
    href: "/admin/orders",
    label: "Orders",
    children: [
      { href: "/admin/orders", label: "Orders" },
      { href: "/admin/orders/drafts", label: "Drafts" },
      { href: "/admin/orders/abandoned", label: "Abandoned checkouts" },
    ],
  },
  {
    href: "/admin/products",
    label: "Products",
    children: [
      { href: "/admin/products", label: "Products" },
      { href: "/admin/collections", label: "Collections" },
      { href: "/admin/inventory", label: "Inventory" },
      { href: "/admin/purchase-orders", label: "Purchase orders" },
      { href: "/admin/transfers", label: "Transfers" },
      { href: "/admin/gift-cards", label: "Gift cards" },
    ],
  },
  {
    href: "/admin/customers",
    label: "Customers",
    children: [
      { href: "/admin/customers", label: "Customers" },
      { href: "/admin/customers/segments", label: "Segments" },
    ],
  },
  {
    href: "/admin/marketing",
    label: "Marketing",
    children: [
      { href: "/admin/marketing", label: "Campaigns" },
      { href: "/admin/marketing/attribution", label: "Attribution" },
      { href: "/admin/marketing/automations", label: "Automations" },
    ],
  },
  { href: "/admin/discounts", label: "Discounts" },
  {
    href: "/admin/content",
    label: "Content",
    children: [
      { href: "/admin/content/metaobjects", label: "Custom objects" },
      { href: "/admin/content/files", label: "Files" },
      { href: "/admin/content/menus", label: "Menus" },
      { href: "/admin/content/blog-posts", label: "Blog posts" },
    ],
  },
  { href: "/admin/markets", label: "Markets" },
  {
    href: "/admin/analytics",
    label: "Analytics",
    children: [
      { href: "/admin/analytics", label: "Dashboards" },
      { href: "/admin/analytics/reports", label: "Reports" },
      { href: "/admin/analytics/live", label: "Live view" },
    ],
  },
  {
    href: "/admin/online-store",
    label: "Website",
    children: [
      { href: "/admin/online-store/themes", label: "Themes" },
      { href: "/admin/online-store/pages", label: "Pages" },
      { href: "/admin/online-store/navigation", label: "Navigation" },
      { href: "/admin/online-store/preferences", label: "Preferences" },
      { href: "/admin/online-store/domains", label: "Domains" },
    ],
  },
  { href: "/admin/pos", label: "In person" },
  { href: "/admin/apps", label: "Apps" },
];

export const settingsNav: NavChild[] = [
  { href: "/admin/settings/general", label: "General" },
  { href: "/admin/settings/plan", label: "Plan" },
  { href: "/admin/settings/billing", label: "Billing" },
  { href: "/admin/settings/users", label: "Users and permissions" },
  { href: "/admin/settings/payments", label: "Payments" },
  { href: "/admin/settings/checkout", label: "Checkout" },
  { href: "/admin/settings/customer-accounts", label: "Customer accounts" },
  { href: "/admin/settings/shipping", label: "Shipping and delivery" },
  { href: "/admin/settings/taxes", label: "Taxes and duties" },
  { href: "/admin/settings/locations", label: "Locations" },
  { href: "/admin/settings/notifications", label: "Notifications" },
  { href: "/admin/settings/domains", label: "Domains" },
  { href: "/admin/settings/languages", label: "Languages" },
  { href: "/admin/settings/metafields", label: "Custom data" },
  { href: "/admin/settings/customer-events", label: "Customer events" },
  { href: "/admin/settings/privacy", label: "Customer privacy" },
  { href: "/admin/settings/brand", label: "Brand" },
  { href: "/admin/settings/apps", label: "Apps and sales channels" },
  { href: "/admin/settings/gift-cards", label: "Gift cards" },
];
