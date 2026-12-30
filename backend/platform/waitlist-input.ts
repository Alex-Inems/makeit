import { isValidEmail, normalizeEmail } from "@/lib/auth/email";

export type WaitlistField = "fullName" | "email" | "phone";

export type WaitlistInput = {
  fullName: string;
  email: string;
  phone: string;
  sellsAlready: boolean;
};

export type WaitlistFieldErrors = Partial<Record<WaitlistField, string>>;

const EMAIL_MESSAGE = "Enter a real email, like you@business.com.";
const PHONE_MESSAGE = "Enter a valid WhatsApp number, like 080... or +234...";

export function normalizeWaitlistPhone(value: string) {
  return value.replace(/\D+/g, "");
}

function emailLooksReal(email: string) {
  if (!isValidEmail(email)) return false;
  const [local, domain = ""] = email.split("@");
  if (!local || local.length > 64 || domain.length > 253) return false;
  const labels = domain.split(".");
  if (labels.length < 2 || labels.some((label) => !label || label.length > 63 || label.startsWith("-") || label.endsWith("-"))) {
    return false;
  }
  const tld = labels[labels.length - 1] || "";
  return /^[a-z]{2,24}$/.test(tld);
}

function phoneLooksReal(phone: string) {
  if (phone.length < 10 || phone.length > 15) return false;
  if (/^(\d)\1+$/.test(phone)) return false;
  if (phone.startsWith("0")) return phone.length === 11;
  if (phone.startsWith("234")) return phone.length === 13;
  return true;
}

export function waitlistFieldErrors(body: {
  fullName?: string;
  email?: string;
  phone?: string;
}): WaitlistFieldErrors {
  const fullName = String(body.fullName || "").trim().replace(/\s+/g, " ");
  const email = normalizeEmail(String(body.email || ""));
  const phone = normalizeWaitlistPhone(String(body.phone || ""));
  const errors: WaitlistFieldErrors = {};

  if (fullName.length < 2 || fullName.length > 80) errors.fullName = "Enter your full name.";
  if (!emailLooksReal(email)) errors.email = EMAIL_MESSAGE;
  if (!phoneLooksReal(phone)) errors.phone = PHONE_MESSAGE;
  return errors;
}

export function parseWaitlistInput(body: {
  fullName?: string;
  email?: string;
  phone?: string;
  sellsAlready?: boolean | string;
}): { ok: true; value: WaitlistInput } | { ok: false; errors: WaitlistFieldErrors } {
  const errors = waitlistFieldErrors(body);
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      fullName: String(body.fullName || "").trim().replace(/\s+/g, " "),
      email: normalizeEmail(String(body.email || "")),
      phone: normalizeWaitlistPhone(String(body.phone || "")),
      sellsAlready: body.sellsAlready === true || body.sellsAlready === "true" || body.sellsAlready === "yes",
    },
  };
}
