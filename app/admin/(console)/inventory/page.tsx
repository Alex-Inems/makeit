"use client";

import { useEffect, useState } from "react";
import { Card, PageHeader } from "@/components/admin/ui";
import { formatMoney } from "@/lib/shop/money";

type Row = {
  id: string;
  sku: string | null;
  cost: number | null;
  product_variants: {
    title: string;
    price: number;
    products: { id: string; title: string } | null;
  } | null;
  inventory_levels: Array<{ id: string; available: number; locations: { name: string } | null }>;
};

export default function InventoryPage() {
  const [rows, setRows] = useState<Row[]>([]);

  async function load() {
    const res = await fetch("/api/shop/inventory");
    const json = await res.json();
    setRows(json.rows ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function save(levelId: string, available: number) {
    await fetch("/api/shop/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level_id: levelId, available }),
    });
    await load();
  }

  return (
    <div>
      <PageHeader title="Inventory" subtitle="On hand by location" />
      <Card>
        <div className="admin-table-wrap">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="px-4 py-2">Product</th>
              <th className="px-4 py-2">SKU</th>
              <th className="px-4 py-2">Unavailable</th>
              <th className="px-4 py-2">Committed</th>
              <th className="px-4 py-2">Available</th>
              <th className="px-4 py-2">On hand</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const level = row.inventory_levels?.[0];
              return (
                <tr key={row.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    {row.product_variants?.products?.title}
                    <div className="text-xs text-muted">{formatMoney(row.product_variants?.price ?? 0)}</div>
                  </td>
                  <td className="px-4 py-3">{row.sku}</td>
                  <td className="px-4 py-3">0</td>
                  <td className="px-4 py-3">0</td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      defaultValue={level?.available ?? 0}
                      className="h-8 w-20 rounded border border-line px-2"
                      onBlur={(e) => level && void save(level.id, Number(e.target.value))}
                    />
                  </td>
                  <td className="px-4 py-3">
                    {level?.available ?? 0}
                    <div className="text-xs text-muted">{level?.locations?.name}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </Card>
    </div>
  );
}
