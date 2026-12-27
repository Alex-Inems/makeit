"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Page() {
  const router = useRouter();
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = String(new FormData(event.currentTarget).get("title") || "").trim();
    if (!title) {
      setError("Asset Name");
      return;
    }
    if (!fileName) {
      setError("Asset Image");
      return;
    }
    router.push("/dashboard/products/variations");
  }

  return (
    <form onSubmit={onSubmit}>
      <p className="mb-2 text-[13px] text-[#667085]">
        <Link href="/dashboard/products">Products</Link>
        {" > "}
        <Link href="/dashboard/products/variations">Variation Assets</Link>
        {" > "}
        Add Product Variation Asset
      </p>
      <h1 className="mb-5 text-[28px] font-semibold tracking-tight text-[#1d2433]">Add Product Variation Asset</h1>
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      <section className="mb-4 space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[18px] font-semibold">Variation Asset Details</h2>
        <label className="block text-[14px] font-medium">
          Asset Name*
          <input name="title" required placeholder="Size chart, Color Scheme, Frame Sizes" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
        </label>
        <div>
          <p className="text-[14px] font-medium">Asset Image*</p>
          <label className="mt-2 block cursor-pointer rounded-xl border border-dashed border-[#d0d5dd] px-4 py-8 text-center text-[14px] text-[#667085]">
            {fileName || "Click to select file from File Manager"}
            <span className="mt-1 block">Or upload new file</span>
            <input type="file" accept="image/*" className="hidden" onChange={(event) => setFileName(event.target.files?.[0]?.name || "")} />
          </label>
          <p className="mt-2 text-[13px] text-[#667085]">Your image needs to be at least 300×300 pixels, preferably a square image.</p>
        </div>
      </section>
      <button type="submit" className="h-11 rounded-full bg-[#ff751f] px-5 text-[14px] font-semibold text-white">
        Create Variation Asset
      </button>
    </form>
  );
}
