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
      { href: "/admin/products/variations", label: "Variation Assets" },
      { href: "/admin/product-groups", label: "Product Groups" },
    ],
  },
  { href: "/admin/balance", label: "Wallet & Payouts" },
  {
    href: "/admin/orders",
    label: "Sales",
    exact: true,
    children: [
      { href: "/admin/orders", label: "Sales", exact: true },
      { href: "/admin/orders/orders", label: "Orders" },
      { href: "/admin/bookings", label: "Bookings" },
      { href: "/admin/orders/approvals", label: "Approval Requests" },
      { href: "/admin/orders/abandoned", label: "Abandoned Transactions", exact: true },
      { href: "/admin/orders/abandoned-cart", label: "Abandoned Cart Emails" },
      { href: "/admin/orders/disputes", label: "Disputes", badge: "New" },
      { href: "/admin/orders/transfers", label: "Offline (transfer) Payments", badge: "New" },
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
  { href: "/admin/settings/profile", label: "Profile Settings", hint: "Name, photo, bio and social links" },
  { href: "/admin/settings/email-preferences", label: "Email Preferences", hint: "Which emails Yangaa sends you" },
  { href: "/admin/settings/notifications", label: "Notifications", hint: "Which alerts you get and where" },
  { href: "/admin/settings/general", label: "General Store Settings", hint: "Name, link, logo, contact, tax and checkout" },
  { href: "/admin/settings/currencies", label: "Store Currencies", hint: "The currencies you sell in and exchange rates" },
  { href: "/admin/settings/shipping", label: "Store Delivery Settings", hint: "Shipping fees, zones and pickup" },
  { href: "/admin/settings/templates", label: "Store Templates", hint: "How your store looks" },
  { href: "/admin/settings/support-channels", label: "Store Support Channels", hint: "How buyers reach you" },
  { href: "/admin/settings/legal-pages", label: "Legal Pages", hint: "Terms, privacy and refund policy" },
  { href: "/admin/settings/domains", label: "Custom Domain", hint: "Use your own web address" },
  { href: "/admin/settings/payouts", label: "Payout Settings", hint: "The bank account your money goes to" },
  { href: "/admin/settings/custom-charges", label: "Custom Charge Settings", hint: "Extra fees added at checkout" },
  { href: "/admin/settings/billing", label: "Billings", hint: "Your Yangaa plan, renewal and invoices" },
  { href: "/admin/settings/security/two-factor", label: "Two-factor Authentication", hint: "A second step at sign-in and withdrawals" },
  { href: "/admin/settings/password", label: "Change Password", hint: "Change the password you sign in with" },
  { href: "/admin/settings/security/devices", label: "Sign Out Other Devices", hint: "Stay signed in on this device only" },
];

export const settingsGroups: Array<{
  label: string;
  items: Array<{ href: string; label: string; hint: string; badge?: string }>;
}> = [
  {
    label: "Account",
    items: [
      { href: "/admin/settings/profile", label: "Profile Settings", hint: "Name, photo, bio and social links" },
      { href: "/admin/settings/email-preferences", label: "Email Preferences", hint: "Which emails Yangaa sends you" },
      { href: "/admin/settings/notifications", label: "Notifications", hint: "Which alerts you get and where" },
    ],
  },
  {
    label: "Store",
    items: [
      { href: "/admin/settings/general", label: "General Store Settings", hint: "Name, link, logo, contact, tax and checkout" },
      { href: "/admin/settings/currencies", label: "Store Currencies", hint: "The currencies you sell in and exchange rates", badge: "Improved" },
      { href: "/admin/settings/shipping", label: "Store Delivery Settings", hint: "Shipping fees, zones and pickup" },
      { href: "/admin/settings/templates", label: "Store Templates", hint: "How your store looks" },
      { href: "/admin/settings/support-channels", label: "Store Support Channels", hint: "How buyers reach you" },
      { href: "/admin/settings/legal-pages", label: "Legal Pages", hint: "Terms, privacy and refund policy" },
      { href: "/admin/settings/domains", label: "Custom Domain", hint: "Use your own web address" },
    ],
  },
  {
    label: "Payments",
    items: [
      { href: "/admin/settings/payouts", label: "Payout Settings", hint: "The bank account your money goes to" },
      { href: "/admin/settings/custom-charges", label: "Custom Charge Settings", hint: "Extra fees added at checkout", badge: "New" },
      { href: "/admin/settings/billing", label: "Billings", hint: "Your Yangaa plan, renewal and invoices" },
    ],
  },
  {
    label: "Security",
    items: [
      { href: "/admin/settings/security/two-factor", label: "Two-factor Authentication", hint: "A second step at sign-in and withdrawals" },
      { href: "/admin/settings/password", label: "Change Password", hint: "Change the password you sign in with" },
      { href: "/admin/settings/security/devices", label: "Sign Out Other Devices", hint: "Stay signed in on this device only" },
    ],
  },
];
