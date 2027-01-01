"use client";

import { Suspense, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PhotoCrop } from "@/components/admin/photo-crop";
import { compactImageFile } from "@/lib/media/compact-image";
import { formatMoney, formatNairaInput, nairaToKobo, parseNaira } from "@/lib/shop/money";
import { unitProfit } from "@/lib/shop/profit";
import { OutlineEditor } from "@/components/admin/outline-editor";
import { withOutline } from "@/lib/storefront/outline";

const TYPE_LABELS: Record<string, string> = {
  digital_product: "Digital Product",
  ticket_product: "Ticket & Masterclass",
  service_product: "Service",
  subscription_product: "Subscription",
  physical_product: "Physical Product",
  booking_product: "Bookings",
  bundle_product: "Bundle",
  course_product: "Course (Hosted on Yangaa)",
  stream_product: "Stream online only video/audio",
  flexible_subscription: "Flexible Subscription",
  community_product: "Community",
  membership_course: "Membership Course (Hosted on Yangaa) [BETA]",
};

const FILE_TYPES = new Set([
  "digital_product",
  "bundle_product",
  "course_product",
  "stream_product",
  "membership_course",
]);

const QTY_TYPES = new Set([
  "physical_product",
  "ticket_product",
  "booking_product",
  "community_product",
  "service_product",
]);

const SIZE_PRESETS = ["XS", "S", "M", "L", "XL", "XXL"];
const COLOR_PRESETS = ["Black", "White", "Red", "Blue", "Green", "Yellow", "Pink", "Brown", "Beige", "Grey"];

const TYPE_COPY: Record<
  string,
  {
    heading: string;
    variantTitle: string;
    variantHint: string;
    addVariant: string;
    fileTitle?: string;
    fileHint?: string;
    fileAccept?: string;
  }
> = {
  digital_product: {
    heading: "Add Digital Product",
    variantTitle: "License options",
    variantHint: "Add personal, commercial, or team licenses if buyers can pick a version.",
    addVariant: "Add license option",
    fileTitle: "Download file",
    fileHint: "Buyers get this file after payment. Compress multiple files into one .zip.",
    fileAccept: ".pdf,.zip,.doc,.docx,.xls,.xlsx,.txt,.mp3,.mp4,application/pdf,application/zip",
  },
  ticket_product: {
    heading: "Add Ticket or Masterclass",
    variantTitle: "Ticket types",
    variantHint: "Add Regular, VIP, Early bird, or other ticket types with their own price and quantity.",
    addVariant: "Add ticket type",
  },
  service_product: {
    heading: "Add Service",
    variantTitle: "Service packages",
    variantHint: "Add packages such as Basic, Standard, or Premium if you sell more than one offer.",
    addVariant: "Add package",
  },
  subscription_product: {
    heading: "Add Subscription",
    variantTitle: "Subscription plans",
    variantHint: "Add monthly, yearly, or other plans if buyers can choose a billing option.",
    addVariant: "Add plan",
  },
  physical_product: {
    heading: "Add Physical Product",
    variantTitle: "Size, color, and other options",
    variantHint: "Pick sizes and colors below, or add extra options such as material or style.",
    addVariant: "Add another option",
  },
  booking_product: {
    heading: "Add Booking",
    variantTitle: "Session types",
    variantHint: "Add 30-minute, 60-minute, or other session types if you offer more than one.",
    addVariant: "Add session type",
  },
  bundle_product: {
    heading: "Add Bundle",
    variantTitle: "Bundle tiers",
    variantHint: "Add Starter, Plus, or other tiers, each with its own price.",
    addVariant: "Add bundle tier",
    fileTitle: "Bundle files",
    fileHint: "Upload the files buyers receive with this bundle. Use a .zip for more than one file.",
    fileAccept: ".pdf,.zip,.doc,.docx,.xls,.xlsx,.txt,.mp3,.mp4,application/pdf,application/zip",
  },
  course_product: {
    heading: "Add Course",
    variantTitle: "Course access options",
    variantHint: "Add Standard or Mentorship access if learners can choose a version.",
    addVariant: "Add access option",
    fileTitle: "Course files",
    fileHint: "Upload lesson videos, audio, or a .zip of course materials.",
    fileAccept: ".pdf,.zip,.mp3,.mp4,.m4a,video/*,audio/*,application/pdf,application/zip",
  },
  stream_product: {
    heading: "Add Stream",
    variantTitle: "Viewing options",
    variantHint: "Add rental or full-access options if viewers can choose how they watch.",
    addVariant: "Add viewing option",
    fileTitle: "Video or audio file",
    fileHint: "Upload the video or audio buyers will stream. This stays online-only.",
    fileAccept: ".mp3,.m4a,.mp4,.mov,video/*,audio/*",
  },
  flexible_subscription: {
    heading: "Add Flexible Subscription",
    variantTitle: "Payment plans",
    variantHint: "Add installment plans if buyers can choose how they pay.",
    addVariant: "Add payment plan",
  },
  community_product: {
    heading: "Add Community",
    variantTitle: "Membership tiers",
    variantHint: "Add Basic, Pro, or other membership tiers with their own price.",
    addVariant: "Add membership tier",
  },
  membership_course: {
    heading: "Add Membership Course",
    variantTitle: "Membership plans",
    variantHint: "Add monthly or yearly membership plans for this course.",
    addVariant: "Add membership plan",
    fileTitle: "Course files",
    fileHint: "Upload the course files members can access while their plan is active.",
    fileAccept: ".pdf,.zip,.mp3,.mp4,.m4a,video/*,audio/*,application/pdf,application/zip",
  },
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function ChipPicker({
  label,
  presets,
  values,
  draft,
  onDraft,
  onChange,
}: {
  label: string;
  presets: string[];
  values: string[];
  draft: string;
  onDraft: (value: string) => void;
  onChange: (values: string[]) => void;
}) {
  function toggle(value: string) {
    onChange(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  }
  function addDraft() {
    const next = draft.trim();
    if (!next) return;
    if (!values.includes(next)) onChange([...values, next]);
    onDraft("");
  }
  return (
    <div>
      <p className="text-[14px] font-medium">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {[...new Set([...presets, ...values])].map((item) => {
          const on = values.includes(item);
          return (
            <button
              key={item}
              type="button"
              onClick={() => toggle(item)}
              className={`h-10 rounded-full border px-3 text-[14px] font-semibold ${
                on ? "border-[#ff751f] bg-[#fff1e8] text-[#1d2433]" : "border-[#ece7f2] bg-white text-[#344054]"
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addDraft();
            }
          }}
          placeholder={`Add a custom ${label.toLowerCase()}`}
          className="h-12 min-w-0 flex-1 rounded-xl border border-[#ece7f2] px-3 text-[16px] text-[#1d2433]"
        />
        <button type="button" onClick={addDraft} className="h-12 rounded-full border border-[#ece7f2] px-4 text-[15px] font-semibold text-[#1d2433]">
          Add {label.toLowerCase()}
        </button>
      </div>
    </div>
  );
}

async function uploadMediaInBackground(productId: string, photos: File[], digitalFile: File | null, wantActive: boolean) {
  for (const photo of photos) {
    const body = new FormData();
    body.set("file", photo);
    const media = await fetch(`/api/shop/products/${productId}/media`, { method: "POST", body });
    if (!media.ok) throw new Error("Could not upload the product photo");
  }
  if (digitalFile) {
    const body = new FormData();
    body.set("file", digitalFile);
    const digital = await fetch(`/api/shop/products/${productId}/digital`, { method: "POST", body });
    if (!digital.ok) throw new Error("Could not upload the download file");
  }
  if (wantActive) {
    const published = await fetch(`/api/shop/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "active" }),
    });
    if (!published.ok) throw new Error("Could not put this item in the shop");
  }
}

export default function CreateProductPage() {
  return (
    <Suspense fallback={<div className="min-h-40" />}>
      <CreateProductForm />
    </Suspense>
  );
}

function ProfitPreview({ supplier, selling }: { supplier: string; selling: string }) {
  const sellingNaira = parseNaira(selling);
  const supplierNaira = parseNaira(supplier);
  const ready = Number.isFinite(sellingNaira) && sellingNaira >= 0 && Number.isFinite(supplierNaira) && supplierNaira >= 0 && (selling.trim() || supplier.trim());
  const money = unitProfit(nairaToKobo(Number.isFinite(sellingNaira) ? sellingNaira : 0), nairaToKobo(Number.isFinite(supplierNaira) ? supplierNaira : 0));
  return (
    <div className="rounded-xl border border-[#ece7f2] bg-[#f8fafc] px-3 py-3 text-[14px]">
      <p className="font-medium text-[#1d2433]">What the customer pays</p>
      <p className="mt-1 text-[13px] leading-5 text-[#667085]">
        Customers see your selling price plus Yangaa’s 4% fee. Bachs adds its own payment fee on the payment page and tells the customer there. You still receive the selling price you enter. Your profit is that price minus your supplier cost.
      </p>
      <div className="mt-3 space-y-1.5">
        <PreviewRow label="You receive" value={ready ? formatMoney(money.selling) : "—"} />
        <PreviewRow label="Yangaa fee (4%)" value={ready ? formatMoney(money.fee) : "—"} />
        <PreviewRow label="Customer sees" value={ready ? formatMoney(money.customer) : "—"} strong />
        <PreviewRow label="Supplier cost" value={ready ? formatMoney(money.cost) : "—"} />
        <PreviewRow label="Your profit" value={ready ? formatMoney(money.profit) : "—"} strong />
      </div>
    </div>
  );
}

function PreviewRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-[#667085]">{label}</span>
      <span className={strong ? "font-semibold text-[#1d2433]" : "text-[#1d2433]"}>{value}</span>
    </div>
  );
}

function CreateProductForm() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const type = params.get("type") || "digital_product";
  const physical = type === "physical_product";
  const needsFile = FILE_TYPES.has(type);
  const tracksQty = QTY_TYPES.has(type);
  const copy = TYPE_COPY[type] || TYPE_COPY.digital_product;
  const formRef = useRef<HTMLFormElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const digitalInput = useRef<HTMLInputElement>(null);
  const [formKey, setFormKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [cropQueue, setCropQueue] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [digitalFile, setDigitalFile] = useState<File | null>(null);
  const [advanced, setAdvanced] = useState(false);
  const [categories, setCategories] = useState<Array<{ id: string; title: string; handle: string }>>([]);
  const [categoryId, setCategoryId] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [variants, setVariants] = useState<Array<{ id: string; title: string; price: string; inventory: string }>>([]);
  const [sizes, setSizes] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [sizeDraft, setSizeDraft] = useState("");
  const [colorDraft, setColorDraft] = useState("");
  const [outline, setOutline] = useState<string[]>([""]);
  const [supplierPrice, setSupplierPrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [, startTransition] = useTransition();
  const typeLabel = TYPE_LABELS[type] || "Digital Product";

  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  function resetForm() {
    setPhotos([]);
    setPreviews((current) => {
      current.forEach((url) => URL.revokeObjectURL(url));
      return [];
    });
    setDigitalFile(null);
    setAdvanced(false);
    setNewCategory("");
    setVariants([]);
    setSizes([]);
    setColors([]);
    setSizeDraft("");
    setColorDraft("");
    setSupplierPrice("");
    setSellingPrice("");
    setError("");
    setSaving(false);
    setCategoryId("");
    formRef.current?.reset();
    if (photoInput.current) photoInput.current.value = "";
    if (digitalInput.current) digitalInput.current.value = "";
    setFormKey((value) => value + 1);
  }

  useEffect(() => {
    resetForm();
  }, [pathname, type]);

  useEffect(() => {
    void fetch("/api/shop/collections", { credentials: "same-origin", cache: "no-store" })
      .then((res) => res.json())
      .then((json: { collections?: Array<{ id: string; title: string; handle: string }> }) => {
        const rows = (json.collections || []).filter((item) => item.handle !== "all");
        setCategories(rows);
        setCategoryId((current) => current || rows[0]?.id || "");
      })
      .catch(() => undefined);
  }, [formKey]);

  async function createCategory() {
    const title = newCategory.trim();
    if (!title) {
      setError("Type a category name");
      return;
    }
    setCreatingCategory(true);
    setError("");
    try {
      const res = await fetch("/api/shop/collections", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.collection?.id) {
        setError(json.error || "Could not create category");
        return;
      }
      const created = { id: String(json.collection.id), title: String(json.collection.title || title), handle: String(json.collection.handle || "") };
      setCategories((current) => [...current.filter((item) => item.id !== created.id), created]);
      setCategoryId(created.id);
      setNewCategory("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create category");
    } finally {
      setCreatingCategory(false);
    }
  }

  function pickPhotos(list: FileList | null) {
    const raw = list ? [...list].filter((file) => file.type.startsWith("image/") && file.size > 0) : [];
    if (!raw.length) return;
    previews.forEach((url) => URL.revokeObjectURL(url));
    setPhotos([]);
    setPreviews([]);
    setCropQueue(raw.slice(0, 6));
  }

  async function addCroppedPhoto(file: File) {
    const next = await compactImageFile(file);
    setPhotos((current) => [...current, next].slice(0, 6));
    setPreviews((current) => [...current, URL.createObjectURL(next)].slice(0, 6));
  }

  function typeDetails(form: FormData) {
    const rows: Array<[string, string]> = [];
    const add = (label: string, name: string) => {
      const value = String(form.get(name) || "").trim();
      if (value) rows.push([label, value]);
    };
    if (type === "digital_product") {
      add("File type", "file_kind");
      add("Access", "access_mode");
    }
    if (type === "ticket_product") {
      add("Event date", "event_date");
      add("Event time", "event_time");
      add("Venue or link", "venue");
      add("Tickets available", "inventory");
    }
    if (type === "service_product") {
      add("Duration", "duration");
      add("Delivery", "delivery_mode");
      add("How many can book", "inventory");
    }
    if (type === "subscription_product" || type === "community_product" || type === "membership_course") {
      add("Billing interval", "billing_interval");
      add("Trial days", "trial_days");
    }
    if (type === "physical_product") {
      if (sizes.length) rows.push(["Sizes", sizes.join(", ")]);
      if (colors.length) rows.push(["Colors", colors.join(", ")]);
      add("Quantity available", "inventory");
      add("Weight (kg)", "weight");
    }
    if (type === "booking_product") {
      add("Session length", "duration");
      add("Slots available", "inventory");
      add("Available days", "available_days");
    }
    if (type === "bundle_product") add("What's included", "bundle_includes");
    if (type === "course_product" || type === "membership_course") {
      add("Number of lessons", "lesson_count");
      add("Access", "access_mode");
    }
    if (type === "stream_product") {
      add("Media type", "media_kind");
      add("Duration", "duration");
    }
    if (type === "flexible_subscription") {
      add("Minimum first payment", "first_payment");
      add("Number of installments", "installments");
    }
    if (type === "community_product") add("Member limit", "inventory");
    return rows;
  }

  async function save(status: "draft" | "active", form: HTMLFormElement) {
    if (!photos.length) {
      setError("Add images");
      return;
    }
    if (needsFile && !digitalFile) {
      setError(type === "stream_product" ? "Upload the video or audio file" : "Give buyer access to a file");
      return;
    }
    const data = new FormData(form);
    const title = String(data.get("title") || "").trim();
    const price = parseNaira(data.get("price"));
    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a price like 30,000");
      return;
    }
    const supplier = physical ? parseNaira(data.get("supplier_price")) : null;
    if (physical && (!Number.isFinite(supplier) || (supplier ?? 0) < 0)) {
      setError("Enter a supplier price like 18,000");
      return;
    }
    const inventory = Number(data.get("inventory") || 0);
    const bodyHtml = String(data.get("body_html") || "");
    if (!title) {
      setError("Product Name");
      return;
    }
    if (!categoryId) {
      setError("Choose or create a category");
      return;
    }
    if (type === "ticket_product" && inventory < 1) {
      setError("Enter how many tickets are available");
      return;
    }
    const optionVariants =
      physical && (sizes.length || colors.length)
        ? (sizes.length ? sizes : [""]).flatMap((size) =>
            (colors.length ? colors : [""]).map((color) => [size, color].filter(Boolean).join(" / ")),
          )
        : [];
    const namedVariants = [
      ...optionVariants.map((title) => ({ title, price, inventory: tracksQty ? inventory : 0 })),
      ...variants.map((item) => ({
        title: item.title.trim(),
        price: Number.isFinite(parseNaira(item.price)) ? parseNaira(item.price) || price : price,
        inventory: tracksQty ? Number(item.inventory || inventory || 0) : 0,
      })),
    ].filter((item) => item.title);
    if (variants.length && variants.some((item) => !item.title.trim())) {
      setError("Give every variant a name");
      return;
    }
    const details = typeDetails(data);
    const detailHtml = details.length
      ? `<ul>${details.map(([label, value]) => `<li><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</li>`).join("")}</ul>`
      : "";
    const tags = withOutline(
      details.map(([label, value]) => `${label}: ${value}`),
      ["course_product", "membership_course", "ticket_product", "digital_product", "stream_product", "bundle_product"].includes(type) ? outline : [],
    );
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/shop/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          price,
          supplier_price: physical ? supplier : undefined,
          inventory: tracksQty ? inventory : 0,
          body_html: `${bodyHtml}${detailHtml}` || undefined,
          status: "draft",
          is_digital: needsFile ? "1" : undefined,
          product_type: typeLabel,
          collection_id: categoryId,
          tags,
          variants: namedVariants,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.product?.id) {
        if (json.email_verification_required) {
          setError("Verify your email first — then your products will show in the shop.");
          window.setTimeout(() => router.push("/dashboard/verify-email?from=/dashboard/products/new"), 1200);
          return;
        }
        setError(json.error || "Could not save");
        return;
      }
      await uploadMediaInBackground(String(json.product.id), photos, needsFile ? digitalFile : null, status === "active");
      resetForm();
      startTransition(() => {
        router.push("/dashboard/products?added=1");
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  const crumbs = useMemo(
    () => [
      { href: "/dashboard/products", label: "Products" },
      { href: "/dashboard/products/new", label: "Select a Product Type" },
      { href: "", label: copy.heading },
    ],
    [copy.heading],
  );

  const qtyLabel =
    type === "ticket_product"
      ? "How many tickets*"
      : type === "booking_product"
        ? "How many slots*"
        : type === "community_product"
          ? "How many members"
          : type === "service_product"
            ? "How many can book"
            : "Quantity Available";

  return (
    <form
      key={formKey}
      ref={formRef}
      className="text-[16px] text-[#1d2433] [&_h1]:text-[28px] [&_h2]:text-[20px] [&_input]:text-[16px] [&_label]:text-[16px] [&_p]:text-[15px] [&_select]:text-[16px] [&_textarea]:text-[16px] sm:[&_label]:text-[14px] sm:[&_p]:text-[13px]"
      onSubmit={(event) => {
        event.preventDefault();
        void save("active", event.currentTarget);
      }}
    >
      <p className="mb-2 text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">
        {crumbs.map((crumb, index) => (
          <span key={crumb.label}>
            {index ? " > " : null}
            {crumb.href ? (
              <Link href={crumb.href} className="hover:text-[#ff751f]">
                {crumb.label}
              </Link>
            ) : (
              crumb.label
            )}
          </span>
        ))}
      </p>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">{copy.heading}</h1>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={saving}
            className="h-11 rounded-full border border-[#ece7f2] bg-white px-4 text-[14px] font-semibold"
            onClick={(event) => {
              const form = event.currentTarget.form;
              if (form) void save("draft", form);
            }}
          >
            Save as Draft
          </button>
          <button type="submit" disabled={saving} className="h-11 rounded-full bg-[#ff751f] px-4 text-[14px] font-semibold text-white">
            {saving ? "Saving…" : "Save Product"}
          </button>
        </div>
      </div>
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}

      <section className="mb-4 space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <label className="block text-[14px] font-medium">
          Product Type:
          <select className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" value={type} disabled>
            <option value={type}>{typeLabel}</option>
          </select>
        </label>
        <label className="block text-[14px] font-medium">
          Product Name*
          <input name="title" required placeholder="Product Name" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
        </label>
        <label className="block text-[14px] font-medium">
          Add Description*
          <textarea name="body_html" placeholder="Insert text here..." className="mt-1.5 min-h-32 w-full rounded-xl border border-[#ece7f2] px-3 py-2" />
        </label>
        {["course_product", "membership_course", "ticket_product", "digital_product", "stream_product", "bundle_product"].includes(type) ? (
          <OutlineEditor
            label={type === "ticket_product" ? "Timeline" : type === "course_product" || type === "membership_course" ? "Syllabus" : "What's included"}
            help="Each line belongs to this item only. It shows on the Campus page for this course, event, or download."
            lines={outline}
            onChange={setOutline}
          />
        ) : null}
        <div>
          <p className="text-[14px] font-medium">Product Images*</p>
          <p className="mt-1 text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">
            Add up to 6 images, at least 300×300 pixels and preferably square. The cover (first image) is shown first on your store; drag to reorder.
          </p>
          <button type="button" className="mt-3 w-full rounded-xl border border-dashed border-[#d0d5dd] px-4 py-8 text-[16px] text-[#344054] sm:text-[14px] sm:text-[#667085]" onClick={() => photoInput.current?.click()}>
            {previews.length ? (
              <span className="flex flex-wrap justify-center gap-2">
                {previews.map((src) => (
                  <img key={src} src={src} alt="" className="h-20 w-20 rounded-lg object-cover" />
                ))}
              </span>
            ) : (
              <>
                Add images
                <span className="mt-1 block">Your first image is the cover buyers see.</span>
              </>
            )}
          </button>
          <input ref={photoInput} type="file" accept="image/*" multiple className="hidden" onChange={(event) => { pickPhotos(event.target.files); event.target.value = ""; }} />
          {cropQueue[0] ? (
            <PhotoCrop
              file={cropQueue[0]}
              aspect={1}
              onCancel={() => setCropQueue((current) => current.slice(1))}
              onDone={(file) => {
                setCropQueue((current) => current.slice(1));
                void addCroppedPhoto(file);
              }}
            />
          ) : null}
        </div>
      </section>

      <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[18px] font-semibold">Pricing Setup</h2>
        <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">
          {physical
            ? "Enter what you pay the supplier, then what buyers pay. Yangaa takes 4% of the selling price."
            : "Set what buyers will pay for this product, in each currency your store sells in."}
        </p>
        {physical ? (
          <label className="block text-[14px] font-medium">
            Supplier Price*
            <span className="mt-1.5 flex h-11 overflow-hidden rounded-xl border border-[#ece7f2]">
              <span className="grid w-16 place-items-center bg-[#f8fafc] text-[13px]">NGN</span>
              <input
                name="supplier_price"
                type="text"
                inputMode="decimal"
                required
                placeholder="18,000"
                value={supplierPrice}
                onChange={(event) => setSupplierPrice(event.target.value)}
                className="min-w-0 flex-1 px-3 outline-none"
                onBlur={(event) => {
                  if (event.target.value.trim()) {
                    const formatted = formatNairaInput(event.target.value);
                    event.target.value = formatted;
                    setSupplierPrice(formatted);
                  }
                }}
              />
            </span>
          </label>
        ) : null}
        <label className="block text-[14px] font-medium">
          {physical ? "Selling Price*" : "Sales Prices*"}
          <span className="mt-1.5 flex h-11 overflow-hidden rounded-xl border border-[#ece7f2]">
            <span className="grid w-16 place-items-center bg-[#f8fafc] text-[13px]">NGN</span>
            <input
              name="price"
              type="text"
              inputMode="decimal"
              required
              placeholder="30,000"
              value={physical ? sellingPrice : undefined}
              onChange={physical ? (event) => setSellingPrice(event.target.value) : undefined}
              className="min-w-0 flex-1 px-3 outline-none"
              onBlur={(event) => {
                if (event.target.value.trim()) {
                  const formatted = formatNairaInput(event.target.value);
                  event.target.value = formatted;
                  if (physical) setSellingPrice(formatted);
                }
              }}
            />
          </span>
        </label>
        {physical ? (
          <ProfitPreview supplier={supplierPrice} selling={sellingPrice} />
        ) : (
          <p className="text-[15px] leading-5 text-[#344054] sm:text-[13px] sm:text-[#667085]">
            Customers see this price plus Yangaa’s 4% fee. Bachs adds its payment fee on the payment page. You receive the amount you enter. Enter 0 to make it free.
          </p>
        )}
        {type === "flexible_subscription" ? (
          <>
            <label className="block text-[14px] font-medium">
              Minimum first payment
              <span className="mt-1.5 flex h-11 overflow-hidden rounded-xl border border-[#ece7f2]">
                <span className="grid w-16 place-items-center bg-[#f8fafc] text-[13px]">NGN</span>
                <input
                  name="first_payment"
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  className="min-w-0 flex-1 px-3 outline-none"
                  onBlur={(event) => {
                    if (event.target.value.trim()) event.target.value = formatNairaInput(event.target.value);
                  }}
                />
              </span>
            </label>
            <label className="block text-[14px] font-medium">
              Number of installments
              <input name="installments" type="number" min="2" placeholder="3" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
            </label>
          </>
        ) : null}
        <label className="flex items-start gap-2 text-[14px]">
          <input type="checkbox" className="mt-1" />
          <span>
            Show original price
            <span className="block text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Display a struck-out original price to emphasise</span>
          </span>
        </label>
      </section>

      {type === "ticket_product" ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Ticket details</h2>
          <label className="block text-[14px] font-medium">
            How many tickets*
            <input name="inventory" type="number" min="1" required defaultValue="50" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <label className="block text-[14px] font-medium">
            Event date
            <input name="event_date" type="date" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <label className="block text-[14px] font-medium">
            Event time
            <input name="event_time" type="time" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <label className="block text-[14px] font-medium">
            Venue or online link
            <input name="venue" placeholder="Hall name, city, or meeting link" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
        </section>
      ) : null}

      {type === "service_product" ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Service details</h2>
          <label className="block text-[14px] font-medium">
            Duration
            <input name="duration" placeholder="e.g. 60 minutes" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <label className="block text-[14px] font-medium">
            How it is delivered
            <select name="delivery_mode" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" defaultValue="Online">
              <option>Online</option>
              <option>In person</option>
              <option>Online or in person</option>
            </select>
          </label>
          <label className="block text-[14px] font-medium">
            How many can book
            <input name="inventory" type="number" defaultValue="0" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Set to 0 if you can take unlimited bookings.</p>
        </section>
      ) : null}

      {type === "subscription_product" || type === "community_product" || type === "membership_course" ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">{type === "subscription_product" ? "Subscription details" : "Membership details"}</h2>
          <label className="block text-[14px] font-medium">
            Billing interval
            <select name="billing_interval" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" defaultValue="Monthly">
              <option>Weekly</option>
              <option>Monthly</option>
              <option>Quarterly</option>
              <option>Yearly</option>
            </select>
          </label>
          <label className="block text-[14px] font-medium">
            Trial days
            <input name="trial_days" type="number" min="0" defaultValue="0" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          {type === "community_product" ? (
            <label className="block text-[14px] font-medium">
              How many members
              <input name="inventory" type="number" defaultValue="0" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
            </label>
          ) : null}
        </section>
      ) : null}

      {physical ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Inventory & Shipping</h2>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Selling physical products? You can set the delivery locations and prices on the delivery settings page.</p>
          <label className="block text-[14px] font-medium">
            Quantity Available
            <input name="inventory" type="number" defaultValue="0" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Set quantity to 0 for unlimited.</p>
          <ChipPicker label="Size" presets={SIZE_PRESETS} values={sizes} draft={sizeDraft} onDraft={setSizeDraft} onChange={setSizes} />
          <ChipPicker label="Color" presets={COLOR_PRESETS} values={colors} draft={colorDraft} onDraft={setColorDraft} onChange={setColors} />
          <label className="block text-[14px] font-medium">
            Product Weight (kg)
            <input name="weight" type="number" step="0.01" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Enter the weight of 1 unit in kilograms which will be used to calculate live shipping rates at checkout.</p>
        </section>
      ) : null}

      {type === "booking_product" ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Booking details</h2>
          <label className="block text-[14px] font-medium">
            Session length
            <input name="duration" placeholder="e.g. 45 minutes" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <label className="block text-[14px] font-medium">
            How many slots*
            <input name="inventory" type="number" min="1" required defaultValue="10" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <label className="block text-[14px] font-medium">
            Available days
            <input name="available_days" placeholder="e.g. Mon–Fri, 9am–5pm" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
        </section>
      ) : null}

      {type === "bundle_product" ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Bundle details</h2>
          <label className="block text-[14px] font-medium">
            What is included
            <textarea name="bundle_includes" placeholder="List the products or files in this bundle" className="mt-1.5 min-h-24 w-full rounded-xl border border-[#ece7f2] px-3 py-2" />
          </label>
        </section>
      ) : null}

      {type === "course_product" || type === "membership_course" ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Course details</h2>
          <label className="block text-[14px] font-medium">
            Number of lessons
            <input name="lesson_count" type="number" min="1" placeholder="8" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <label className="block text-[14px] font-medium">
            Access
            <select name="access_mode" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" defaultValue="Watch and download">
              <option>Watch and download</option>
              <option>Watch only</option>
            </select>
          </label>
        </section>
      ) : null}

      {type === "digital_product" ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Digital details</h2>
          <label className="block text-[14px] font-medium">
            File type
            <select name="file_kind" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" defaultValue="Ebook or PDF">
              <option>Ebook or PDF</option>
              <option>Template</option>
              <option>Printable</option>
              <option>Audio</option>
              <option>Video</option>
              <option>Other file</option>
            </select>
          </label>
          <label className="block text-[14px] font-medium">
            Access
            <select name="access_mode" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" defaultValue="Downloadable">
              <option>Downloadable</option>
              <option>View only</option>
            </select>
          </label>
        </section>
      ) : null}

      {type === "stream_product" ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Stream details</h2>
          <label className="block text-[14px] font-medium">
            Media type
            <select name="media_kind" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" defaultValue="Video">
              <option>Video</option>
              <option>Audio</option>
            </select>
          </label>
          <label className="block text-[14px] font-medium">
            Duration
            <input name="duration" placeholder="e.g. 42 minutes" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
        </section>
      ) : null}

      {needsFile ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">{copy.fileTitle || "File Upload"}</h2>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">{copy.fileHint}</p>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Maximum File Size: 750 MB</p>
          <button type="button" className="w-full rounded-xl border border-dashed border-[#d0d5dd] px-4 py-8 text-[16px] text-[#344054] sm:text-[14px] sm:text-[#667085]" onClick={() => digitalInput.current?.click()}>
            {digitalFile ? digitalFile.name : "Click to select file from File Manager"}
            <span className="mt-1 block">Or upload new file</span>
          </button>
          <input
            ref={digitalInput}
            type="file"
            accept={copy.fileAccept}
            className="hidden"
            onChange={(event) => setDigitalFile(event.target.files?.[0] || null)}
          />
        </section>
      ) : null}

      <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[18px] font-semibold">Yangaa Discovery (Categorize your Product)</h2>
        <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">
          Every product needs a category. Pick one from your store, or create a new category here.
        </p>
        <label className="block text-[16px] font-medium sm:text-[14px]">
          Category*
          <select
            required
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className="mt-1.5 h-12 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px] text-[#1d2433]"
          >
            <option value="">{categories.length ? "Select category" : "Create a category to continue"}</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[16px] font-medium">
          New category
          <input
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
            placeholder="Type a category name, for example Fashion or Courses"
            className="mt-1.5 h-14 w-full rounded-xl border border-[#ece7f2] px-4 text-[18px] text-[#1d2433]"
          />
        </label>
        <button
          type="button"
          disabled={creatingCategory}
          onClick={() => void createCategory()}
          className="h-14 w-full rounded-full border border-[#ff751f] bg-[#fff1e8] text-[16px] font-semibold text-[#c4320a]"
        >
          {creatingCategory ? "Creating…" : "Create category"}
        </button>
      </section>

      <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[18px] font-semibold">{copy.variantTitle}</h2>
        <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">{copy.variantHint}</p>
        {physical && (sizes.length || colors.length) ? (
          <p className="text-[15px] text-[#344054]">
            Buyers will see {(sizes.length || 1) * (colors.length || 1)} option{(sizes.length || 1) * (colors.length || 1) === 1 ? "" : "s"} from the sizes and colors you picked.
          </p>
        ) : null}
        {variants.map((variant, index) => (
          <div key={variant.id} className="grid gap-2 rounded-xl border border-[#ece7f2] p-3 sm:grid-cols-[1fr_8rem_7rem_auto]">
            <input
              value={variant.title}
              onChange={(event) =>
                setVariants((current) => current.map((item) => (item.id === variant.id ? { ...item, title: event.target.value } : item)))
              }
              placeholder={`${copy.addVariant.replace("Add ", "")} ${index + 1}`}
              className="h-12 rounded-xl border border-[#ece7f2] px-3 text-[16px] text-[#1d2433]"
            />
            <input
              value={variant.price}
              onChange={(event) =>
                setVariants((current) => current.map((item) => (item.id === variant.id ? { ...item, price: event.target.value } : item)))
              }
              onBlur={(event) => {
                if (!event.target.value.trim()) return;
                const formatted = formatNairaInput(event.target.value);
                setVariants((current) => current.map((item) => (item.id === variant.id ? { ...item, price: formatted } : item)));
              }}
              type="text"
              inputMode="decimal"
              placeholder="Price"
              className="h-12 rounded-xl border border-[#ece7f2] px-3 text-[16px] text-[#1d2433]"
            />
            {tracksQty ? (
              <input
                value={variant.inventory}
                onChange={(event) =>
                  setVariants((current) => current.map((item) => (item.id === variant.id ? { ...item, inventory: event.target.value } : item)))
                }
                type="number"
                placeholder={qtyLabel.replace("*", "")}
                className="h-12 rounded-xl border border-[#ece7f2] px-3 text-[16px] text-[#1d2433]"
              />
            ) : (
              <span />
            )}
            <button
              type="button"
              className="h-12 rounded-full border border-[#ece7f2] px-4 text-[15px] font-semibold text-[#1d2433]"
              onClick={() => setVariants((current) => current.filter((item) => item.id !== variant.id))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className="h-12 rounded-full border border-[#ece7f2] px-4 text-[16px] font-semibold text-[#1d2433] sm:text-[14px]"
          onClick={() =>
            setVariants((current) => [
              ...current,
              { id: `${Date.now()}-${current.length}`, title: "", price: "", inventory: "0" },
            ])
          }
        >
          {copy.addVariant}
        </button>
      </section>

      <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-semibold">Advanced Options</h2>
          <button type="button" className="text-[13px] font-medium text-[#ff751f]" onClick={() => setAdvanced((value) => !value)}>
            {advanced ? "Hide" : "Nothing set"}
          </button>
        </div>
        {advanced ? (
          <div className="space-y-3 text-[14px]">
            <p className="font-medium">More Details</p>
            <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Nothing set</p>
            <label className="block">
              Pre-Order Release Date
              <input type="date" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" />
              Automatically redirect the buyer to an external URL after a purchase
            </label>
            <p className="font-medium">Checkout & access settings</p>
            <label className="block">
              Checkout Button Text
              <input className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" defaultChecked={physical} />
              <span>
                Optional Delivery Settings
                <span className="block text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Require delivery/shipping address on checkout.</span>
              </span>
            </label>
          </div>
        ) : null}
      </section>
    </form>
  );
}
