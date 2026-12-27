import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = "c:/Users/user/Desktop/makeit";

function write(rel, contents) {
  const path = join(root, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

function indexPage({ title, resource, createHref, createLabel, columns, rowHref, extra }) {
  const cols = JSON.stringify(columns);
  return `"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title=${JSON.stringify(title)}
      resource=${JSON.stringify(resource)}
      ${createHref ? `createHref=${JSON.stringify(createHref)}` : ""}
      ${createLabel ? `createLabel=${JSON.stringify(createLabel)}` : ""}
      columns={${cols}}
      ${rowHref ? `rowHref={(row) => \`${rowHref}\`}` : ""}
      ${extra || ""}
    />
  );
}
`;
}

const indexes = [
  {
    file: "app/dashboard/(console)/orders/drafts/page.tsx",
    title: "Drafts",
    resource: "draft_orders",
    createHref: "/dashboard/orders/drafts/new",
    createLabel: "Create order",
    columns: [
      { key: "name", label: "Draft" },
      { key: "email", label: "Customer" },
      { key: "total_price", label: "Total", type: "money" },
      { key: "status", label: "Status", type: "badge" },
      { key: "created_at", label: "Date", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/orders/abandoned/page.tsx",
    title: "Abandoned checkouts",
    resource: "checkouts",
    columns: [
      { key: "email", label: "Customer" },
      { key: "total_price", label: "Total", type: "money" },
      { key: "status", label: "Status", type: "badge" },
      { key: "updated_at", label: "Last activity", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/collections/page.tsx",
    title: "Collections",
    resource: "collections",
    createHref: "/dashboard/collections/new",
    createLabel: "Create collection",
    columns: [
      { key: "title", label: "Title" },
      { key: "collection_type", label: "Type" },
      { key: "collection_products", label: "Products", type: "count" },
      { key: "updated_at", label: "Updated", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/purchase-orders/page.tsx",
    title: "Purchase orders",
    resource: "purchase_orders",
    createHref: "/dashboard/purchase-orders/new",
    createLabel: "Create purchase order",
    columns: [
      { key: "name", label: "Purchase order" },
      { key: "supplier", label: "Supplier" },
      { key: "status", label: "Status", type: "badge" },
      { key: "total_cost", label: "Total", type: "money" },
      { key: "created_at", label: "Date", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/transfers/page.tsx",
    title: "Transfers",
    resource: "transfers",
    createHref: "/dashboard/transfers/new",
    createLabel: "Create transfer",
    columns: [
      { key: "name", label: "Transfer" },
      { key: "status", label: "Status", type: "badge" },
      { key: "created_at", label: "Date", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/gift-cards/page.tsx",
    title: "Gift cards",
    resource: "gift_cards",
    createHref: "/dashboard/gift-cards/new",
    createLabel: "Issue gift card",
    columns: [
      { key: "code_last_characters", label: "Code" },
      { key: "initial_value", label: "Initial value", type: "money" },
      { key: "balance", label: "Current balance", type: "money" },
      { key: "status", label: "Status", type: "badge" },
    ],
  },
  {
    file: "app/dashboard/(console)/customers/segments/page.tsx",
    title: "Segments",
    resource: "customer_segments",
    columns: [
      { key: "name", label: "Segment" },
      { key: "query", label: "Query" },
      { key: "created_at", label: "Created", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/marketing/page.tsx",
    title: "Campaigns",
    resource: "marketing_campaigns",
    createHref: "/dashboard/marketing/new",
    createLabel: "Create campaign",
    columns: [
      { key: "name", label: "Campaign" },
      { key: "channel", label: "Channel" },
      { key: "status", label: "Status", type: "badge" },
      { key: "budget", label: "Budget", type: "money" },
    ],
  },
  {
    file: "app/dashboard/(console)/marketing/automations/page.tsx",
    title: "Automations",
    resource: "automations",
    createHref: "/dashboard/marketing/automations/new",
    createLabel: "Create automation",
    columns: [
      { key: "name", label: "Automation" },
      { key: "trigger", label: "Trigger" },
      { key: "enabled", label: "Enabled" },
    ],
  },
  {
    file: "app/dashboard/(console)/discounts/page.tsx",
    title: "Discounts",
    resource: "discounts",
    createHref: "/dashboard/discounts/new",
    createLabel: "Create discount",
    columns: [
      { key: "title", label: "Discount" },
      { key: "value_type", label: "Type" },
      { key: "value", label: "Value" },
      { key: "starts_at", label: "Starts", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/content/metaobjects/page.tsx",
    title: "Metaobjects",
    resource: "metaobject_definitions",
    columns: [
      { key: "name", label: "Definition" },
      { key: "type", label: "Type" },
    ],
  },
  {
    file: "app/dashboard/(console)/content/files/page.tsx",
    title: "Files",
    resource: "files",
    columns: [
      { key: "filename", label: "File" },
      { key: "mime_type", label: "Type" },
      { key: "size_bytes", label: "Size" },
      { key: "created_at", label: "Date", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/content/menus/page.tsx",
    title: "Menus",
    resource: "menus",
    columns: [
      { key: "title", label: "Menu" },
      { key: "handle", label: "Handle" },
      { key: "menu_items", label: "Items", type: "count" },
    ],
  },
  {
    file: "app/dashboard/(console)/content/blog-posts/page.tsx",
    title: "Blog posts",
    resource: "articles",
    createHref: "/dashboard/content/blog-posts/new",
    createLabel: "Create blog post",
    columns: [
      { key: "title", label: "Title" },
      { key: "author", label: "Author" },
      { key: "published_at", label: "Published", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/markets/page.tsx",
    title: "Markets",
    resource: "markets",
    createHref: "/dashboard/markets/new",
    createLabel: "Add market",
    columns: [
      { key: "name", label: "Market" },
      { key: "currency", label: "Currency" },
      { key: "status", label: "Status", type: "badge" },
      { key: "primary_market", label: "Primary" },
    ],
  },
  {
    file: "app/dashboard/(console)/analytics/reports/page.tsx",
    title: "Reports",
    resource: "reports",
    columns: [
      { key: "name", label: "Report" },
      { key: "category", label: "Category" },
    ],
  },
  {
    file: "app/dashboard/(console)/online-store/themes/page.tsx",
    title: "Themes",
    resource: "themes",
    columns: [
      { key: "name", label: "Theme" },
      { key: "role", label: "Role", type: "badge" },
      { key: "created_at", label: "Added", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/online-store/pages/page.tsx",
    title: "Pages",
    resource: "pages",
    createHref: "/dashboard/online-store/pages/new",
    createLabel: "Add page",
    columns: [
      { key: "title", label: "Title" },
      { key: "handle", label: "Handle" },
      { key: "published_at", label: "Visibility", type: "date" },
    ],
  },
  {
    file: "app/dashboard/(console)/online-store/navigation/page.tsx",
    title: "Navigation",
    resource: "menus",
    columns: [
      { key: "title", label: "Menu" },
      { key: "handle", label: "Handle" },
      { key: "menu_items", label: "Links", type: "count" },
    ],
  },
  {
    file: "app/dashboard/(console)/online-store/domains/page.tsx",
    title: "Domains",
    resource: "domains",
    columns: [
      { key: "host", label: "Domain" },
      { key: "kind", label: "Type", type: "badge" },
      { key: "ssl_enabled", label: "SSL" },
    ],
  },
  {
    file: "app/dashboard/(console)/apps/page.tsx",
    title: "Apps",
    resource: "apps",
    columns: [
      { key: "title", label: "App" },
      { key: "embedded", label: "Embedded" },
      { key: "api_key", label: "API key" },
    ],
  },
];

for (const spec of indexes) {
  const { file, ...rest } = spec;
  write(file, indexPage(rest));
}

write(
  "app/dashboard/(console)/analytics/page.tsx",
  `"use client";

import { useEffect, useState } from "react";
import { Card, PageHeader } from "@/components/admin/ui";

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  useEffect(() => {
    void fetch("/api/shop/bootstrap").then((r) => r.json()).then(setData);
  }, []);
  return (
    <div>
      <PageHeader title="Analytics" subtitle="Live from orders on this shop" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-muted uppercase">Total sales</p>
          <p className="mt-2 text-2xl font-semibold">{data?.stats?.salesLabel ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted uppercase">Customers</p>
          <p className="mt-2 text-2xl font-semibold">{data?.stats?.customerCount ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted uppercase">Open checkouts</p>
          <p className="mt-2 text-2xl font-semibold">{data?.stats?.openCheckouts ?? "—"}</p>
        </Card>
      </div>
    </div>
  );
}
`,
);

write(
  "app/dashboard/(console)/analytics/live/page.tsx",
  `"use client";

import { Card, PageHeader } from "@/components/admin/ui";

export default function LiveViewPage() {
  return (
    <div>
      <PageHeader title="Live view" subtitle="Sessions on the online store right now" />
      <Card className="p-8 text-sm text-muted">No live sessions. Open the storefront in another tab to generate traffic.</Card>
    </div>
  );
}
`,
);

write(
  "app/dashboard/(console)/marketing/attribution/page.tsx",
  `"use client";

import { Card, PageHeader } from "@/components/admin/ui";

export default function AttributionPage() {
  return (
    <div>
      <PageHeader title="Attribution" subtitle="How customers find this shop" />
      <Card className="p-8 text-sm text-muted">Direct is the only channel until pixels fire from the storefront.</Card>
    </div>
  );
}
`,
);

write(
  "app/dashboard/(console)/online-store/page.tsx",
  `import { redirect } from "next/navigation";
export default function OnlineStoreIndex() {
  redirect("/dashboard/online-store/themes");
}
`,
);

write(
  "app/dashboard/(console)/online-store/preferences/page.tsx",
  `"use client";

import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm, shopValue } from "@/components/admin/settings-form";

export default function PreferencesPage() {
  return (
    <SettingsForm
      title="Store preferences"
      subtitle="Password page and brand color"
      build={(form) => ({
        shop: {
          password_enabled: form.get("password_enabled") === "on",
          brand_color: String(form.get("brand_color") || "#008060"),
        },
      })}
    >
      <PrefsFields />
    </SettingsForm>
  );
}

function PrefsFields() {
  return (
    <>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="password_enabled" />
        Enable password page
      </label>
      <Field label="Brand color">
        <input name="brand_color" type="color" defaultValue="#008060" className="h-9 w-16" />
      </Field>
    </>
  );
}
`,
);

write(
  "app/dashboard/(console)/pos/page.tsx",
  `"use client";

import { ResourceIndex } from "@/components/admin/resource-index";
import { Card, PageHeader } from "@/components/admin/ui";

export default function PosPage() {
  return (
    <div>
      <PageHeader title="Point of Sale" subtitle="Locations that can take in-person payments" />
      <Card className="mb-4 p-4 text-sm text-muted">
        POS uses the same catalog, customers, taxes and inventory as Online Store. Assign a location as a retail source.
      </Card>
      <ResourceIndex
        title="POS locations"
        resource="locations"
        columns={[
          { key: "name", label: "Location" },
          { key: "city", label: "City" },
          { key: "active", label: "Active" },
        ]}
      />
    </div>
  );
}
`,
);

const creates = [
  {
    file: "app/dashboard/(console)/collections/new/page.tsx",
    title: "Create collection",
    type: "collections",
    back: "/dashboard/collections",
    fields: [
      ["title", "Title"],
      ["body_html", "Description", "textarea"],
      ["collection_type", "Type"],
    ],
  },
  {
    file: "app/dashboard/(console)/purchase-orders/new/page.tsx",
    title: "Create purchase order",
    type: "purchase_orders",
    back: "/dashboard/purchase-orders",
    fields: [
      ["name", "Name"],
      ["supplier", "Supplier"],
    ],
  },
  {
    file: "app/dashboard/(console)/transfers/new/page.tsx",
    title: "Create transfer",
    type: "transfers",
    back: "/dashboard/transfers",
    fields: [["name", "Name"]],
  },
  {
    file: "app/dashboard/(console)/gift-cards/new/page.tsx",
    title: "Issue gift card",
    type: "gift_cards",
    back: "/dashboard/gift-cards",
    transform: `({ initial_value, note }) => ({ initial_value: Math.round(Number(initial_value || 0) * 100), balance: Math.round(Number(initial_value || 0) * 100), note, code_last_characters: Math.random().toString(36).slice(-4).toUpperCase(), status: "active" })`,
    fields: [
      ["initial_value", "Initial value (NGN)", "number"],
      ["note", "Note"],
    ],
  },
  {
    file: "app/dashboard/(console)/marketing/new/page.tsx",
    title: "Create campaign",
    type: "marketing_campaigns",
    back: "/dashboard/marketing",
    fields: [
      ["name", "Name"],
      ["channel", "Channel"],
    ],
  },
  {
    file: "app/dashboard/(console)/marketing/automations/new/page.tsx",
    title: "Create automation",
    type: "automations",
    back: "/dashboard/marketing/automations",
    fields: [
      ["name", "Name"],
      ["trigger", "Trigger"],
    ],
  },
  {
    file: "app/dashboard/(console)/content/blog-posts/new/page.tsx",
    title: "Create blog post",
    type: "articles",
    back: "/dashboard/content/blog-posts",
    fields: [
      ["title", "Title"],
      ["handle", "Handle"],
      ["author", "Author"],
      ["body_html", "Body", "textarea"],
    ],
  },
  {
    file: "app/dashboard/(console)/markets/new/page.tsx",
    title: "Add market",
    type: "markets",
    back: "/dashboard/markets",
    fields: [
      ["name", "Name"],
      ["handle", "Handle"],
      ["currency", "Currency"],
    ],
  },
  {
    file: "app/dashboard/(console)/online-store/pages/new/page.tsx",
    title: "Add page",
    type: "pages",
    back: "/dashboard/online-store/pages",
    fields: [
      ["title", "Title"],
      ["handle", "Handle"],
      ["body_html", "Content", "textarea"],
    ],
  },
  {
    file: "app/dashboard/(console)/orders/drafts/new/page.tsx",
    title: "Create order",
    type: "draft_orders",
    back: "/dashboard/orders/drafts",
    transform: `({ email, note }) => ({ name: "D" + Date.now().toString().slice(-6), email, note, status: "open" })`,
    fields: [
      ["email", "Customer email"],
      ["note", "Note"],
    ],
  },
];

for (const spec of creates) {
  const fields = spec.fields
    .map(([name, label, kind]) => {
      if (kind === "textarea") {
        return `<Field label="${label}"><textarea name="${name}" className={areaClass} /></Field>`;
      }
      return `<Field label="${label}"><input name="${name}" ${kind === "number" ? 'type="number"' : ""} className={inputClass} /></Field>`;
    })
    .join("\n      ");
  write(
    spec.file,
    `"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, areaClass, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title=${JSON.stringify(spec.title)} type=${JSON.stringify(spec.type)} backHref=${JSON.stringify(spec.back)}${spec.transform ? ` transform={${spec.transform}}` : ""}>
      ${fields}
    </CreateResource>
  );
}
`,
  );
}

write(
  "app/dashboard/(console)/discounts/new/page.tsx",
  `"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Field, PageHeader, inputClass } from "@/components/admin/ui";

export default function NewDiscountPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  async function onSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const form = new FormData(event.currentTarget);
    await fetch("/api/shop/discounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    router.push("/dashboard/discounts");
  }
  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl">
      <PageHeader title="Create discount" primary={<Button type="submit" disabled={saving}>Save</Button>} />
      <Card className="space-y-3 p-4">
        <Field label="Title"><input name="title" required className={inputClass} /></Field>
        <Field label="Code"><input name="code" required className={inputClass} /></Field>
        <Field label="Type">
          <select name="value_type" className={inputClass}>
            <option value="percentage">Percentage</option>
            <option value="fixed_amount">Fixed amount</option>
            <option value="free_shipping">Free shipping</option>
          </select>
        </Field>
        <Field label="Value"><input name="value" type="number" defaultValue="10" className={inputClass} /></Field>
      </Card>
    </form>
  );
}
`,
);

const settings = [
  ["general", "General", "Store details, address, and currency", [
    ["name", "Store name"],
    ["email", "Store email", "email"],
    ["customer_email", "Customer email", "email"],
    ["phone", "Phone"],
    ["address1", "Address"],
    ["city", "City"],
    ["zip", "Postal code"],
    ["country_code", "Country"],
    ["currency", "Currency"],
    ["timezone", "Timezone"],
    ["unit_system", "Unit system"],
  ], "shop"],
  ["plan", "Plan", "Current store plan", [], "plan"],
  ["billing", "Billing", "Charges for this shop", [], "billing"],
  ["users", "Users and permissions", "Staff who can access admin", [], "staff"],
  ["payments", "Payments", "Manual capture and supported methods", [], "payments"],
  ["checkout", "Checkout", "Guest checkout and marketing consent", [], "checkout"],
  ["customer-accounts", "Customer accounts", "Legacy or new customer accounts", [], "accounts"],
  ["shipping", "Shipping and delivery", "Zones and rates", [], "shipping"],
  ["taxes", "Taxes and duties", "VAT and inclusive pricing", [], "taxes"],
  ["locations", "Locations", "Warehouses and retail", [], "locations"],
  ["notifications", "Notifications", "Order and account emails", [], "notifications"],
  ["domains", "Domains", "Primary host and aliases", [], "domains-settings"],
  ["languages", "Languages", "Storefront language", [], "languages"],
  ["metafields", "Custom data", "Metafields and metaobjects", [], "metafields"],
  ["customer-events", "Customer events", "Pixels", [], "pixels"],
  ["privacy", "Customer privacy", "Cookie banner and data sale", [], "privacy"],
  ["brand", "Brand", "Logo and color", [], "brand"],
  ["apps", "Apps and sales channels", "Installed apps", [], "apps-settings"],
  ["gift-cards", "Gift cards", "Expiration and suffix", [], "gift"],
];

function settingsPage(kind) {
  if (kind === "shop") return null;
  return kind;
}

write(
  "app/dashboard/(console)/settings/page.tsx",
  `"use client";

import Link from "next/link";
import { settingsNav } from "@/lib/admin/nav";
import { Card, PageHeader } from "@/components/admin/ui";

export default function SettingsIndex() {
  return (
    <div>
      <PageHeader title="Settings" subtitle="Every settings group, wired to this shop" />
      <Card>
        <ul className="divide-y divide-line">
          {settingsNav.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="block px-4 py-3 text-sm hover:bg-sidebar">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
`,
);

write(
  "app/dashboard/(console)/settings/general/page.tsx",
  `"use client";

import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm, shopValue } from "@/components/admin/settings-form";

const keys = ["name","email","customer_email","phone","address1","city","zip","country_code","currency","timezone","unit_system"] as const;
const labels: Record<string, string> = {
  name: "Store name",
  email: "Store email",
  customer_email: "Customer email",
  phone: "Phone",
  address1: "Address",
  city: "City",
  zip: "Postal code",
  country_code: "Country",
  currency: "Store currency",
  timezone: "Timezone",
  unit_system: "Unit system",
};

export default function GeneralSettings() {
  return (
    <SettingsForm
      title="General"
      subtitle="Store details"
      build={(form) => ({ shop: Object.fromEntries(keys.map((key) => [key, String(form.get(key) || "")])) })}
    >
      <GeneralFields />
    </SettingsForm>
  );
}

function GeneralFields() {
  return (
    <>
      {keys.map((key) => (
        <Field key={key} label={labels[key]}>
          <input name={key} className={inputClass} />
        </Field>
      ))}
    </>
  );
}
`,
);

const extraSettings = {
  plan: `"use client";
import { useEffect, useState } from "react";
import { Card, PageHeader } from "@/components/admin/ui";
export default function Page() {
  const [shop, setShop] = useState(null);
  useEffect(() => { void fetch("/api/shop/settings").then(r=>r.json()).then(j=>setShop(j.shop)); }, []);
  return (
    <div>
      <PageHeader title="Plan" />
      <Card className="p-4 text-sm">
        <p className="text-lg font-semibold capitalize">{shop?.plan ?? "trial"}</p>
        <p className="mt-2 text-muted">Trial, Basic, Grow, Advanced, and Plus are stored on this store.</p>
      </Card>
    </div>
  );
}
`,
  billing: `"use client";
import { Card, PageHeader } from "@/components/admin/ui";
export default function Page() {
  return (
    <div>
      <PageHeader title="Billing" />
      <Card className="p-4 text-sm text-muted">No outstanding MAKEIT bill. App charges would list here next to the store plan.</Card>
    </div>
  );
}
`,
  users: `"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Users and permissions"
      resource="shop_staff"
      columns={[
        { key: "email", label: "Email" },
        { key: "first_name", label: "First name" },
        { key: "last_name", label: "Last name" },
        { key: "role", label: "Role", type: "badge" },
      ]}
    />
  );
}
`,
  payments: `"use client";
import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Payments"
      subtitle="Manual payment provider (Paystack/Opay can be added as gateways)"
      build={(form, current) => ({
        settings: {
          ...current.settings,
          payments: { provider: String(form.get("provider")), test_mode: form.get("test_mode") === "on", supported: String(form.get("supported")||"").split(",") },
        },
      })}
    >
      <Field label="Provider"><input name="provider" defaultValue="manual" className={inputClass} /></Field>
      <Field label="Supported methods"><input name="supported" defaultValue="card,transfer,opay" className={inputClass} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="test_mode" defaultChecked /> Test mode</label>
    </SettingsForm>
  );
}
`,
  checkout: `"use client";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Checkout"
      build={(form, current) => ({
        settings: { ...current.settings, checkout: { guest: form.get("guest")==="on", tipping: form.get("tipping")==="on", marketing_consent: form.get("marketing_consent")==="on" } },
      })}
    >
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="guest" defaultChecked /> Allow guest checkout</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="tipping" /> Tipping</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="marketing_consent" defaultChecked /> Show email marketing consent</label>
    </SettingsForm>
  );
}
`,
  "customer-accounts": `"use client";
import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Customer accounts"
      build={(form, current) => ({ settings: { ...current.settings, customer_accounts: { type: String(form.get("type")) } } })}
    >
      <Field label="Account type">
        <select name="type" className={inputClass} defaultValue="legacy">
          <option value="legacy">Legacy</option>
          <option value="new">New customer accounts</option>
          <option value="disabled">Disabled</option>
        </select>
      </Field>
    </SettingsForm>
  );
}
`,
  shipping: `"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Shipping and delivery"
      resource="shipping_zones"
      columns={[
        { key: "name", label: "Zone" },
        { key: "shipping_rates", label: "Rates", type: "count" },
      ]}
    />
  );
}
`,
  taxes: `"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Taxes and duties"
      resource="tax_rates"
      columns={[
        { key: "name", label: "Tax" },
        { key: "country_code", label: "Country" },
        { key: "rate", label: "Rate" },
      ]}
    />
  );
}
`,
  locations: `"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Locations"
      resource="locations"
      createHref="/dashboard/settings/locations/new"
      createLabel="Add location"
      columns={[
        { key: "name", label: "Location" },
        { key: "city", label: "City" },
        { key: "country_code", label: "Country" },
        { key: "active", label: "Active" },
      ]}
    />
  );
}
`,
  notifications: `"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Notifications"
      resource="notifications"
      columns={[
        { key: "name", label: "Notification" },
        { key: "title", label: "Subject" },
        { key: "enabled", label: "Enabled" },
      ]}
    />
  );
}
`,
  domains: `"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Domains"
      resource="domains"
      columns={[
        { key: "host", label: "Domain" },
        { key: "kind", label: "Type", type: "badge" },
        { key: "ssl_enabled", label: "SSL" },
      ]}
    />
  );
}
`,
  languages: `"use client";
import { Card, PageHeader } from "@/components/admin/ui";
export default function Page() {
  return (
    <div>
      <PageHeader title="Languages" />
      <Card className="p-4 text-sm">English (default). Additional locales would map to translated theme assets and markets.</Card>
    </div>
  );
}
`,
  metafields: `"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Custom data"
      resource="metafields"
      columns={[
        { key: "namespace", label: "Namespace" },
        { key: "key", label: "Key" },
        { key: "type", label: "Type" },
        { key: "owner_resource", label: "Owner" },
      ]}
    />
  );
}
`,
  "customer-events": `"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Customer events"
      resource="pixels"
      columns={[
        { key: "name", label: "Pixel" },
        { key: "runtime_context", label: "Runtime" },
      ]}
    />
  );
}
`,
  privacy: `"use client";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Customer privacy"
      build={(form, current) => ({ settings: { ...current.settings, privacy: { cookie_banner: form.get("cookie_banner")==="on" } } })}
    >
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="cookie_banner" /> Cookie banner</label>
    </SettingsForm>
  );
}
`,
  brand: `"use client";
import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Brand"
      build={(form, current) => ({
        shop: { brand_color: String(form.get("brand_color") || "#008060"), logo_url: String(form.get("logo_url") || "") },
        settings: { ...current.settings, brand: { slogan: String(form.get("slogan") || "") } },
      })}
    >
      <Field label="Brand color"><input name="brand_color" defaultValue="#008060" className={inputClass} /></Field>
      <Field label="Logo URL"><input name="logo_url" className={inputClass} /></Field>
      <Field label="Slogan"><input name="slogan" className={inputClass} /></Field>
    </SettingsForm>
  );
}
`,
  apps: `"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Apps and sales channels"
      resource="apps"
      columns={[
        { key: "title", label: "App" },
        { key: "embedded", label: "Embedded" },
      ]}
    />
  );
}
`,
  "gift-cards": `"use client";
import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Gift cards"
      build={(form, current) => ({ settings: { ...current.settings, gift_cards: { expiry_months: Number(form.get("expiry_months") || 0) } } })}
    >
      <Field label="Expire after (months, 0 = never)"><input name="expiry_months" type="number" defaultValue="0" className={inputClass} /></Field>
    </SettingsForm>
  );
}
`,
};

for (const [slug, source] of Object.entries(extraSettings)) {
  write(`app/dashboard/(console)/settings/${slug}/page.tsx`, source);
}

write(
  "app/dashboard/(console)/settings/locations/new/page.tsx",
  `"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Add location" type="locations" backHref="/dashboard/settings/locations">
      <Field label="Name"><input name="name" required className={inputClass} /></Field>
      <Field label="Address"><input name="address1" className={inputClass} /></Field>
      <Field label="City"><input name="city" className={inputClass} /></Field>
      <Field label="Country"><input name="country_code" defaultValue="NG" className={inputClass} /></Field>
    </CreateResource>
  );
}
`,
);

console.log("generated admin pages");
