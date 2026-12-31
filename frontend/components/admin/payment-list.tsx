import Link from "next/link";
import { formatMoney } from "@/lib/shop/money";

export type PaymentRow = {
  id: string;
  name?: string;
  email?: string;
  product_title?: string;
  created_at?: string;
  financial_status?: string;
  fulfillment_status?: string;
  total_price?: number;
  customer_paid?: number | null;
  processing_fee?: number;
  yangaa_fee?: number;
  store_share?: number;
  bank_fee?: number;
  bank_amount?: number;
  payout_paid?: boolean;
  payment_recorded?: boolean;
  customers?: { first_name?: string | null; last_name?: string | null } | null;
};

function customerName(row: PaymentRow) {
  const person = [row.customers?.first_name, row.customers?.last_name].filter(Boolean).join(" ");
  return person || row.email || "Customer";
}

function when(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function PaymentList({ rows, empty }: { rows: PaymentRow[]; empty: string }) {
  if (!rows.length) {
    return <p className="rounded-2xl border border-[#ece7f2] bg-white px-4 py-12 text-center text-[15px] text-[#667085]">{empty}</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.id}>
          <Link href={`/dashboard/orders/${row.id}`} className="block rounded-2xl border border-[#ece7f2] bg-white p-4 hover:border-[#ff751f]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[16px] font-semibold text-[#1d2433]">{row.product_title || row.name}</p>
                <p className="mt-0.5 text-[13px] text-[#667085]">
                  {row.name} · {customerName(row)} · {when(row.created_at)}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#f2f4f7] px-2 py-1 text-[12px] font-semibold capitalize text-[#344054]">
                {row.financial_status || "open"}
              </span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-3">
              <Money label="Price" value={row.total_price} />
              <Money label="Customer paid" value={row.customer_paid} />
              <Money label="Yangaa fee" value={row.payment_recorded ? row.yangaa_fee : null} />
              <Money label="Sent to you" value={row.payment_recorded ? row.store_share : null} />
              <Money label="Bank fee" value={row.payout_paid ? row.bank_fee : null} />
              <Money label="In your bank" value={row.payout_paid ? row.bank_amount : null} strong />
            </dl>
            {row.processing_fee ? (
              <p className="mt-2 text-[12px] leading-5 text-[#667085]">
                The customer paid {formatMoney(row.processing_fee || 0)} on top for the payment. That fee was not taken from your share.
              </p>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Money({ label, value, strong }: { label: string; value?: number | null; strong?: boolean }) {
  return (
    <div>
      <dt className="text-[#667085]">{label}</dt>
      <dd className={strong ? "font-semibold text-[#1d2433]" : "text-[#1d2433]"}>{typeof value === "number" ? formatMoney(value) : "—"}</dd>
    </div>
  );
}
