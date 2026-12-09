export function prettyStatus(value: string) {
  const key = value.toLowerCase();
  if (key === "active") return "In shop";
  if (key === "draft") return "Hidden";
  if (key === "unfulfilled") return "To pack";
  if (key === "fulfilled") return "Packed";
  if (key === "pending") return "Waiting";
  if (key === "paid") return "Paid";
  if (key === "open") return "Open";
  if (key === "cancelled") return "Cancelled";
  return value;
}
