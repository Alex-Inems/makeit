/** Client-safe readiness check. The secret key itself never leaves the server. */
export function marketplaceBachsReady() {
  return Boolean(process.env.BACHS_API_KEY?.trim());
}
