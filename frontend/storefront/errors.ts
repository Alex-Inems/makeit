/** Turn API / DB noise into short shopper-facing copy. */
export function friendlyStoreError(raw?: string | null, fallback = "Something went wrong. Please try again.") {
  const message = String(raw || "").trim();
  if (!message) return fallback;
  const lower = message.toLowerCase();

  if (/schema cache|does not exist|product_reviews|shop_reviews|product_likes|product_dislikes|not set up/i.test(message)) {
    return "This isn’t available yet. Please try again later.";
  }
  if (/network|fetch failed|failed to fetch|offline/i.test(lower)) {
    return "Check your connection and try again.";
  }
  if (/store not found/i.test(lower)) return "This store could not be found.";
  if (/product not found|image not found/i.test(lower)) return "That item could not be found.";
  if (/pick a rating|enter your name|write a short review/i.test(lower)) return message;
  if (/already liked|already left a thumbs/i.test(lower)) return message;
  if (/duplicate|unique/i.test(lower)) return "That’s already saved.";
  if (/already registered|log in instead/i.test(lower)) return "That email is already registered. Log in instead.";
  if (/no account found|register instead/i.test(lower)) return "No account found. Register instead.";
  if (/jwt|unauthorized|forbidden|permission/i.test(lower)) return "Please sign in again.";
  if (/column|relation|postgres|sql|null value|violates/i.test(lower)) {
    return fallback;
  }
  // Keep short plain sentences; hide long technical dumps.
  if (message.length > 120 || /[{}\[\]`]/.test(message) || /error:/i.test(message)) return fallback;
  return message;
}
