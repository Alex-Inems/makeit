import { digitsOnly } from "@/lib/storefront/model";

export type PhoneCountry = {
  code: string;
  dial: string;
  label: string;
  flag: string;
  currency: string;
  /** National significant number length (without leading 0 / country code). */
  nationalMin: number;
  nationalMax: number;
  example: string;
};

/** Dial codes for WhatsApp — Africa + common markets. */
export const PHONE_COUNTRIES: PhoneCountry[] = [
  { code: "NG", dial: "234", label: "Nigeria", flag: "🇳🇬", currency: "NGN", nationalMin: 10, nationalMax: 10, example: "803 000 0000" },
  { code: "GH", dial: "233", label: "Ghana", flag: "🇬🇭", currency: "GHS", nationalMin: 9, nationalMax: 9, example: "24 000 0000" },
  { code: "KE", dial: "254", label: "Kenya", flag: "🇰🇪", currency: "KES", nationalMin: 9, nationalMax: 9, example: "712 000000" },
  { code: "ZA", dial: "27", label: "South Africa", flag: "🇿🇦", currency: "ZAR", nationalMin: 9, nationalMax: 9, example: "82 000 0000" },
  { code: "EG", dial: "20", label: "Egypt", flag: "🇪🇬", currency: "EGP", nationalMin: 10, nationalMax: 10, example: "100 000 0000" },
  { code: "TZ", dial: "255", label: "Tanzania", flag: "🇹🇿", currency: "TZS", nationalMin: 9, nationalMax: 9, example: "712 000000" },
  { code: "UG", dial: "256", label: "Uganda", flag: "🇺🇬", currency: "UGX", nationalMin: 9, nationalMax: 9, example: "700 000000" },
  { code: "RW", dial: "250", label: "Rwanda", flag: "🇷🇼", currency: "RWF", nationalMin: 9, nationalMax: 9, example: "720 000000" },
  { code: "CI", dial: "225", label: "Côte d’Ivoire", flag: "🇨🇮", currency: "XOF", nationalMin: 10, nationalMax: 10, example: "07 00 00 00 00" },
  { code: "SN", dial: "221", label: "Senegal", flag: "🇸🇳", currency: "XOF", nationalMin: 9, nationalMax: 9, example: "77 000 0000" },
  { code: "CM", dial: "237", label: "Cameroon", flag: "🇨🇲", currency: "XAF", nationalMin: 9, nationalMax: 9, example: "6 00 00 00 00" },
  { code: "US", dial: "1", label: "United States", flag: "🇺🇸", currency: "USD", nationalMin: 10, nationalMax: 10, example: "202 555 0100" },
  { code: "GB", dial: "44", label: "United Kingdom", flag: "🇬🇧", currency: "GBP", nationalMin: 10, nationalMax: 10, example: "7400 000000" },
  { code: "CA", dial: "1", label: "Canada", flag: "🇨🇦", currency: "CAD", nationalMin: 10, nationalMax: 10, example: "416 555 0100" },
  { code: "IN", dial: "91", label: "India", flag: "🇮🇳", currency: "INR", nationalMin: 10, nationalMax: 10, example: "98765 43210" },
  { code: "AE", dial: "971", label: "UAE", flag: "🇦🇪", currency: "AED", nationalMin: 9, nationalMax: 9, example: "50 000 0000" },
];

export function phoneCountryByCode(code: string) {
  return PHONE_COUNTRIES.find((row) => row.code === code) || PHONE_COUNTRIES[0];
}

/** Strip trunk 0 / accidental dial prefix → national significant digits. */
export function nationalDigits(country: PhoneCountry, value: string) {
  let digits = digitsOnly(value);
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (digits.startsWith(country.dial)) digits = digits.slice(country.dial.length);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function validWhatsAppForCountry(country: PhoneCountry, value: string) {
  const national = nationalDigits(country, value);
  return national.length >= country.nationalMin && national.length <= country.nationalMax;
}

/** Digits only, country code included — ready for wa.me / E.164 without +. */
export function whatsappDigitsForCountry(country: PhoneCountry, value: string) {
  const national = nationalDigits(country, value);
  if (!national) return "";
  return `${country.dial}${national}`;
}
