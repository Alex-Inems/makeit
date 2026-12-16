/** Pure email helpers — safe for Client Components. */

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

/** Basic structure check: local@domain.tld — not a deliverability probe. */
export function isValidEmail(value: string) {
  const email = normalizeEmail(value);
  if (!email || email.length > 254) return false;
  if (email.includes("..") || email.startsWith(".") || email.endsWith(".")) return false;
  return /^[a-z0-9](?:[a-z0-9_'+\-.]*[a-z0-9])?@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(
    email,
  );
}
