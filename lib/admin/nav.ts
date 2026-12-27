export type SideLink = { href: string; label: string; exact?: boolean; badge?: string };
export type SideItem = SideLink & { children?: SideLink[] };

/** Creator menu, grouped the same way as Selar’s sidebar. */
export const sideGroups: Array<{ label: string; items: SideItem[] }> = [
  {
    label: "SELL & EARN",
    items: [
  { href: "/dashboard", label: "Home", exact: true },
  {
    href: "/dashboard/products",
    label: "Products",
    exact: true,
    children: [
      { href: "/dashboard/products", label: "Products", exact: true },
      { href: "/dashboard/products/new", label: "Add Product", exact: true },
      { href: "/dashboard/products/featured", label: "Featured Products", exact: true },
      { href: "/dashboard/subscribers", label: "Subscribers" },
      { href: "/dashboard/collections", label: "Product Categories" },
      { href: "/dashboard/products/variations", label: "Variation Assets" },
      { href: "/dashboard/product-groups", label: "Product Groups" },
    ],
  },
  { href: "/dashboard/balance", label: "Wallet & Payouts" },
  {
    href: "/dashboard/orders",
    label: "Sales",
    exact: true,
    children: [
      { href: "/dashboard/orders", label: "Sales", exact: true },
      { href: "/dashboard/orders/orders", label: "Orders" },
      { href: "/dashboard/bookings", label: "Bookings" },
      { href: "/dashboard/orders/approvals", label: "Approval Requests" },
      { href: "/dashboard/orders/abandoned", label: "Abandoned Transactions", exact: true },
      { href: "/dashboard/orders/abandoned-cart", label: "Abandoned Cart Emails" },
      { href: "/dashboard/orders/disputes", label: "Disputes", badge: "New" },
      { href: "/dashboard/orders/transfers", label: "Offline (transfer) Payments", badge: "New" },
    ],
  },
  { href: "/dashboard/customers", label: "Customers" },
    ],
  },
  {
    label: "GROW",
    items: [
  {
    href: "/dashboard/marketing",
    label: "Marketing",
    badge: "New",
    exact: true,
    children: [
      { href: "/dashboard/discounts", label: "Coupons & Discounts" },
      { href: "/dashboard/marketing", label: "Email Campaign", exact: true },
      { href: "/dashboard/marketing/automations", label: "Automations" },
    ],
  },
  { href: "/dashboard/show-love", label: "Show Love" },
  { href: "/dashboard/refer", label: "Refer & Earn" },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    badge: "New",
    exact: true,
    children: [
      { href: "/dashboard/analytics", label: "Analytics Dashboard", exact: true },
      { href: "/dashboard/analytics/reports", label: "Reports" },
    ],
  },
    ],
  },
  {
    label: "STORE SETUP",
    items: [
  { href: "/dashboard/online-store/pages", label: "Pages" },
  { href: "/dashboard/settings/apps", label: "Integrations" },
  { href: "/dashboard/settings", label: "Settings", exact: true },
  { href: "/dashboard/settings/billing", label: "Plans & billing" },
    ],
  },
];

export const bottomNav: SideLink[] = [
  { href: "/dashboard", label: "Home", exact: true },
  { href: "/dashboard/orders", label: "Sales", exact: true },
  { href: "/dashboard/products", label: "Products", exact: true },
  { href: "/dashboard/balance", label: "Wallet" },
  { href: "/dashboard/settings", label: "Settings", exact: true },
];

export const settingsNav: Array<{ href: string; label: string; hint?: string }> = [
  { href: "/dashboard/settings/profile", label: "Profile Settings", hint: "Name, photo, bio and social links" },
  { href: "/dashboard/settings/email-preferences", label: "Email Preferences", hint: "Which emails Yangaa sends you" },
  { href: "/dashboard/settings/notifications", label: "Notifications", hint: "Which alerts you get and where" },
  { href: "/dashboard/settings/general", label: "General Store Settings", hint: "Name, link, logo, contact, tax and checkout" },
  { href: "/dashboard/settings/currencies", label: "Store Currencies", hint: "The currencies you sell in and exchange rates" },
  { href: "/dashboard/settings/shipping", label: "Store Delivery Settings", hint: "Shipping fees, zones and pickup" },
  { href: "/dashboard/settings/templates", label: "Store Templates", hint: "How your store looks" },
  { href: "/dashboard/settings/support-channels", label: "Store Support Channels", hint: "How buyers reach you" },
  { href: "/dashboard/settings/legal-pages", label: "Legal Pages", hint: "Terms, privacy and refund policy" },
  { href: "/dashboard/settings/domains", label: "Custom Domain", hint: "Use your own web address" },
  { href: "/dashboard/settings/payouts", label: "Payout Settings", hint: "The bank account your money goes to" },
  { href: "/dashboard/settings/custom-charges", label: "Custom Charge Settings", hint: "Extra fees added at checkout" },
  { href: "/dashboard/settings/billing", label: "Billings", hint: "Your Yangaa plan, renewal and invoices" },
  { href: "/dashboard/settings/security/two-factor", label: "Two-factor Authentication", hint: "A second step at sign-in and withdrawals" },
  { href: "/dashboard/settings/password", label: "Change Password", hint: "Change the password you sign in with" },
  { href: "/dashboard/settings/security/devices", label: "Sign Out Other Devices", hint: "Stay signed in on this device only" },
];

export const settingsGroups: Array<{
  label: string;
  items: Array<{ href: string; label: string; hint: string; badge?: string }>;
}> = [
  {
    label: "Account",
    items: [
      { href: "/dashboard/settings/profile", label: "Profile Settings", hint: "Name, photo, bio and social links" },
      { href: "/dashboard/settings/email-preferences", label: "Email Preferences", hint: "Which emails Yangaa sends you" },
      { href: "/dashboard/settings/notifications", label: "Notifications", hint: "Which alerts you get and where" },
    ],
  },
  {
    label: "Store",
    items: [
      { href: "/dashboard/settings/general", label: "General Store Settings", hint: "Name, link, logo, contact, tax and checkout" },
      { href: "/dashboard/settings/currencies", label: "Store Currencies", hint: "The currencies you sell in and exchange rates", badge: "Improved" },
      { href: "/dashboard/settings/shipping", label: "Store Delivery Settings", hint: "Shipping fees, zones and pickup" },
      { href: "/dashboard/settings/templates", label: "Store Templates", hint: "How your store looks" },
      { href: "/dashboard/settings/support-channels", label: "Store Support Channels", hint: "How buyers reach you" },
      { href: "/dashboard/settings/legal-pages", label: "Legal Pages", hint: "Terms, privacy and refund policy" },
      { href: "/dashboard/settings/domains", label: "Custom Domain", hint: "Use your own web address" },
    ],
  },
  {
    label: "Payments",
    items: [
      { href: "/dashboard/settings/payouts", label: "Payout Settings", hint: "The bank account your money goes to" },
      { href: "/dashboard/settings/custom-charges", label: "Custom Charge Settings", hint: "Extra fees added at checkout", badge: "New" },
      { href: "/dashboard/settings/billing", label: "Billings", hint: "Your Yangaa plan, renewal and invoices" },
    ],
  },
  {
    label: "Security",
    items: [
      { href: "/dashboard/settings/security/two-factor", label: "Two-factor Authentication", hint: "A second step at sign-in and withdrawals" },
      { href: "/dashboard/settings/password", label: "Change Password", hint: "Change the password you sign in with" },
      { href: "/dashboard/settings/security/devices", label: "Sign Out Other Devices", hint: "Stay signed in on this device only" },
    ],
  },
];
