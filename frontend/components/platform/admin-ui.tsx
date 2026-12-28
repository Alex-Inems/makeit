export function StatusBadge({ status }: { status: string }) {
  const value = status.toLowerCase();
  const tone =
    value === "paid" || value === "active"
      ? "bg-[#ecfdf3] text-[#027a48]"
      : value === "pending" || value === "draft"
        ? "bg-[#fffaeb] text-[#b54708]"
        : value === "voided" || value === "refunded" || value === "cancelled"
          ? "bg-[#fef3f2] text-[#b42318]"
          : "bg-[#f2f4f7] text-[#344054]";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-medium capitalize ${tone}`}>{status}</span>
  );
}

export function PlanBadge({ plan }: { plan: string }) {
  return (
    <span className="inline-flex rounded-full bg-[#fff4ec] px-2.5 py-0.5 text-[12px] font-medium capitalize text-[#c2410c]">
      {plan || "trial"}
    </span>
  );
}

export function Avatar({ name }: { name: string }) {
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#fff1e8] text-[12px] font-semibold text-[#ff751f]">
      {(name.trim()[0] || "•").toUpperCase()}
    </span>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="h-10 w-full rounded-full border border-[#e6e0d8] bg-white px-3 text-[14px] outline-none focus:border-[#ff751f]"
    />
  );
}
