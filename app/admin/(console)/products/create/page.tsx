"use client";

import { Suspense, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { compactImageFile } from "@/lib/media/compact-image";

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

function CreateProductForm() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const type = params.get("type") || "digital_product";
  const physical = type === "physical_product";
  const formRef = useRef<HTMLFormElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const digitalInput = useRef<HTMLInputElement>(null);
  const [formKey, setFormKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [digitalFile, setDigitalFile] = useState<File | null>(null);
  const [advanced, setAdvanced] = useState(false);
  const [categories, setCategories] = useState<Array<{ id: string; title: string; handle: string }>>([]);
  const [categoryId, setCategoryId] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [variants, setVariants] = useState<Array<{ id: string; title: string; price: string; inventory: string }>>([]);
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

  async function pickPhotos(list: FileList | null) {
    const raw = list ? [...list].filter((file) => file.type.startsWith("image/") && file.size > 0) : [];
    const next = await Promise.all(raw.slice(0, 6).map((file) => compactImageFile(file)));
    previews.forEach((url) => URL.revokeObjectURL(url));
    setPhotos(next);
    setPreviews(next.map((file) => URL.createObjectURL(file)));
  }

  async function save(status: "draft" | "active", form: HTMLFormElement) {
    if (!photos.length) {
      setError("Add images");
      return;
    }
    if (!physical && !digitalFile) {
      setError("Give buyer access to a file");
      return;
    }
    const title = String(new FormData(form).get("title") || "").trim();
    const price = Number(new FormData(form).get("price") || 0);
    const inventory = Number(new FormData(form).get("inventory") || 0);
    const bodyHtml = String(new FormData(form).get("body_html") || "");
    if (!title) {
      setError("Product Name");
      return;
    }
    if (!categoryId) {
      setError("Choose or create a category");
      return;
    }
    const namedVariants = variants
      .map((item) => ({
        title: item.title.trim(),
        price: Number(item.price || price || 0),
        inventory: physical ? Number(item.inventory || inventory || 0) : 0,
      }))
      .filter((item) => item.title);
    if (variants.length && namedVariants.length !== variants.length) {
      setError("Give every variant a name");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/shop/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          price,
          inventory: physical ? inventory : 0,
          body_html: bodyHtml || undefined,
          status: "draft",
          is_digital: physical ? undefined : "1",
          product_type: typeLabel,
          collection_id: categoryId,
          variants: namedVariants,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.product?.id) {
        if (json.email_verification_required) {
          setError("Verify your email first — then your products will show in the shop.");
          window.setTimeout(() => router.push("/admin/verify-email?from=/admin/products/new"), 1200);
          return;
        }
        setError(json.error || "Could not save");
        return;
      }
      await uploadMediaInBackground(String(json.product.id), photos, physical ? null : digitalFile, status === "active");
      resetForm();
      startTransition(() => {
        router.push("/admin/products?added=1");
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  const crumbs = useMemo(
    () => [
      { href: "/admin/products", label: "Products" },
      { href: "/admin/products/new", label: "Select a Product Type" },
      { href: "", label: "Add Product" },
    ],
    [],
  );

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
        <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Add Product</h1>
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
          <input ref={photoInput} type="file" accept="image/*" multiple className="hidden" onChange={(event) => void pickPhotos(event.target.files)} />
        </div>
      </section>

      <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[18px] font-semibold">Pricing Setup</h2>
        <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Set what buyers will pay for this product, in each currency your store sells in.</p>
        <label className="block text-[14px] font-medium">
          Sales Prices*
          <span className="mt-1.5 flex h-11 overflow-hidden rounded-xl border border-[#ece7f2]">
            <span className="grid w-16 place-items-center bg-[#f8fafc] text-[13px]">NGN</span>
            <input name="price" type="number" step="0.01" required placeholder="0" className="min-w-0 flex-1 px-3 outline-none" />
          </span>
        </label>
        <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Enter 0 in NGN to make this product free.</p>
        <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Prices are set in your default currency (NGN). To sell in more currencies, enable them on the Currency Settings page.</p>
        <label className="flex items-start gap-2 text-[16px] text-[#344054] sm:text-[14px] sm:text-[#667085]">
          <input type="checkbox" disabled className="mt-1" />
          <span>
            Pay what you want
            <span className="block text-[15px] sm:text-[13px]">Buyers can pay your price or higher - great for tips and support.</span>
            This requires a paid plan
          </span>
        </label>
        <label className="flex items-start gap-2 text-[14px]">
          <input type="checkbox" className="mt-1" />
          <span>
            Show original price
            <span className="block text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Display a struck-out original price to emphasise</span>
          </span>
        </label>
      </section>

      {physical ? (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">Inventory & Shipping</h2>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Selling physical products? You can set the delivery locations and prices on the delivery settings page.</p>
          <label className="block text-[14px] font-medium">
            Quantity Available
            <input name="inventory" type="number" defaultValue="0" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Set quantity to 0 for unlimited.</p>
          <label className="block text-[14px] font-medium">
            Product Weight (kg)
            <input name="weight" type="number" step="0.01" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
          </label>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Enter the weight of 1 unit in kilograms which will be used to calculate live shipping rates at checkout.</p>
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" />
            Alert me when stock is low
            <span className="rounded bg-[#fff1e8] px-1.5 text-[11px] font-semibold text-[#ff751f]">New</span>
          </label>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Low stock alerts aren't available for unlimited products.</p>
          <p className="text-[14px] font-medium">Delivery Profile</p>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Use my store's delivery settings</p>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">You have no delivery profiles yet. Create one on the delivery settings page.</p>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Pin this product to one of your delivery profiles, or leave it on your store's active settings.</p>
        </section>
      ) : (
        <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <h2 className="text-[18px] font-semibold">File Upload</h2>
          <label className="flex items-center gap-2 text-[14px]">
            <input type="checkbox" defaultChecked />
            Give buyer access to a file
          </label>
          <label className="flex items-center gap-2 text-[14px]">
            <input type="radio" name="file_mode" defaultChecked />
            Downloadable File
          </label>
          <label className="flex items-center gap-2 text-[14px]">
            <input type="radio" name="file_mode" />
            Non-downloadable
            <span className="rounded bg-[#fff1e8] px-1.5 text-[11px] font-semibold text-[#ff751f]">Improved</span>
          </label>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">To upload multiple files, compress them into a single .zip file.</p>
          <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Maximum File Size: 750 MB</p>
          <button type="button" className="w-full rounded-xl border border-dashed border-[#d0d5dd] px-4 py-8 text-[16px] text-[#344054] sm:text-[14px] sm:text-[#667085]" onClick={() => digitalInput.current?.click()}>
            {digitalFile ? digitalFile.name : "Click to select file from File Manager"}
            <span className="mt-1 block">Or upload new file</span>
          </button>
          <input
            ref={digitalInput}
            type="file"
            accept=".pdf,.zip,.doc,.docx,.xls,.xlsx,.txt,.mp3,.mp4,application/pdf,application/zip"
            className="hidden"
            onChange={(event) => setDigitalFile(event.target.files?.[0] || null)}
          />
        </section>
      )}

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
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
            placeholder="New category name"
            className="h-12 min-w-0 flex-1 rounded-xl border border-[#ece7f2] px-3 text-[16px] text-[#1d2433]"
          />
          <button
            type="button"
            disabled={creatingCategory}
            onClick={() => void createCategory()}
            className="h-12 rounded-full border border-[#ece7f2] px-4 text-[16px] font-semibold text-[#1d2433] sm:text-[14px]"
          >
            {creatingCategory ? "Creating…" : "Create category"}
          </button>
        </div>
      </section>

      <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[18px] font-semibold">Product Variations</h2>
        <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">This product has multiple variants (options), like different tiers, packages, add-ons, sizes or colors</p>
        {variants.map((variant, index) => (
          <div key={variant.id} className="grid gap-2 rounded-xl border border-[#ece7f2] p-3 sm:grid-cols-[1fr_8rem_7rem_auto]">
            <input
              value={variant.title}
              onChange={(event) =>
                setVariants((current) => current.map((item) => (item.id === variant.id ? { ...item, title: event.target.value } : item)))
              }
              placeholder={`Variant ${index + 1} name`}
              className="h-12 rounded-xl border border-[#ece7f2] px-3 text-[16px] text-[#1d2433]"
            />
            <input
              value={variant.price}
              onChange={(event) =>
                setVariants((current) => current.map((item) => (item.id === variant.id ? { ...item, price: event.target.value } : item)))
              }
              type="number"
              step="0.01"
              placeholder="Price"
              className="h-12 rounded-xl border border-[#ece7f2] px-3 text-[16px] text-[#1d2433]"
            />
            {physical ? (
              <input
                value={variant.inventory}
                onChange={(event) =>
                  setVariants((current) => current.map((item) => (item.id === variant.id ? { ...item, inventory: event.target.value } : item)))
                }
                type="number"
                placeholder="Qty"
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
          Add New Variant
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
            <p className="font-medium">Up-sells & Cross-sells</p>
            <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">When a customer adds this product to cart, recommend up to 4 products they can add to their cart instantly. This is great for increasing sales.</p>
            <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">No product added yet.</p>
            <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">On the product page, show up to 4 other products bought together with this product.</p>
            <p className="font-medium">Checkout & access settings</p>
            <label className="block">
              Checkout Button Text
              <input className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" />
              <span>
                Approve customer purchases
                <span className="block text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Customers will need to request approval before they can pay or access this product.</span>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" />
              <span>
                Hide this product from my store homepage
                <span className="block text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">This product is only accessible from the direct product link.</span>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" />
              <span>
                Limit product purchase per email
                <span className="block text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">When enabled, customers will not be able to purchase this product more than once using the same email address.</span>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" defaultChecked={physical} />
              <span>
                Optional Delivery Settings
                <span className="block text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Require delivery/shipping address on checkout.</span>
              </span>
            </label>
            <p className="font-medium">Custom Checkout Forms</p>
            <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Collect more info from your customers before checkout.</p>
            <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Create custom questions for them to answer before completing their purchase.</p>
            <p className="font-medium">Add a New Question</p>
            <p className="font-medium">Review Screenshots</p>
            <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Screenshots of what buyers have said. They show on the product page beside your product images.</p>
            <p className="font-medium">Sale Notification Recipients</p>
            <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Who else gets an email when this product sells.</p>
            <p className="text-[15px] text-[#344054] sm:text-[13px] sm:text-[#667085]">Type an address and press Enter. Your own address always gets the notification.</p>
          </div>
        ) : null}
      </section>
    </form>
  );
}
