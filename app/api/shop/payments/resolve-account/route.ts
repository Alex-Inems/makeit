import { requireAdmin, shopError } from "@/lib/shop/guard";
import { resolvePaystackAccount } from "@/lib/shop/paystack-subaccount";

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = (await request.json()) as { account_number?: string; bank_code?: string };
    const accountNumber = String(body.account_number || "").trim();
    const bankCode = String(body.bank_code || "").trim();
    if (!accountNumber || !bankCode) {
      return Response.json({ error: "Account number and bank are required" }, { status: 400 });
    }
    const result = await resolvePaystackAccount(accountNumber, bankCode);
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json(result);
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
