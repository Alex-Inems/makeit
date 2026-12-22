import { BRAND_NAME } from "@/lib/brand";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Shop } from "./shop";

export type PolicySeed = { handle: string; title: string; body: string };

export type PolicyShop = {
  name: string;
  email: string;
  city?: string | null;
  phone?: string | null;
};

const SHORT_BODY = 800;

export function policyShopFrom(shop: Pick<Shop, "name" | "email" | "customer_email" | "city" | "phone">): PolicyShop {
  return {
    name: shop.name,
    email: shop.customer_email || shop.email,
    city: shop.city,
    phone: shop.phone,
  };
}

export function defaultStorePolicies(shop: PolicyShop) {
  const name = shop.name.trim() || "this store";
  const email = shop.email.trim() || "the store owner";
  const city = shop.city?.trim() || "the store location";
  const phone = shop.phone?.trim();
  const contact = phone ? `${email} and WhatsApp ${phone}` : email;
  const platform = BRAND_NAME;

  const policies: PolicySeed[] = [
    {
      handle: "refund-policy",
      title: "Return and refund policy",
      body: `${name} — Return and refund policy

This policy is issued by ${name}, the seller of goods and services on this website. ${platform} hosts the store and collects online payments for ${name}. ${name} remains the seller. Refunds for online payments are processed through ${platform} after ${name} approves them.

1. Who handles returns
All return, exchange, replacement, and refund requests must be sent to ${name} at ${contact}. Return parcels go to ${name}. ${platform} processes an approved online refund; ${platform} does not decide whether a return is accepted.

2. Window
You may request a return within 14 days of delivery for unused items in original packaging, with tags and seals intact, unless a product page says the item is final sale, custom, perishable, opened hygiene, or digital.

3. How to request
Write to ${contact} with your order number, the item, and photos of any damage. ${name} will confirm whether a refund, replacement, or store credit applies. Return shipping is paid by you unless ${name} sent the wrong or damaged item.

4. Refunds
Approved refunds are paid using the original payment method or transfer, minus delivery fees, unless the error was ${name}'s. Online refunds go back through the original checkout. Timing depends on the payment provider and ${name}'s bank.

5. Inspection
${name} may refuse a return that is used, washed, damaged, incomplete, or returned after 14 days.

6. Platform disclaimer
If you have a complaint about quality, delay, or a missing refund, your claim is against ${name} only. You release ${platform}, its owners, and contractors from any claim arising from this store's products, delivery, or refunds.

Questions: ${contact}.`,
    },
    {
      handle: "privacy-policy",
      title: "Privacy policy",
      body: `${name} — Privacy policy

This notice explains how ${name} uses customer information, and how ${platform} processes data as the hosting provider.

1. Who is responsible
${name} is the merchant responsible for your order. ${name} decides why order details are collected. ${platform} provides the store software, hosting, and related infrastructure. ${platform} is not your seller and is not responsible for how ${name} uses information once the owner exports it or contacts you off-platform.

2. What ${name} collects
When you browse, order, message, or create an account, ${name} may collect name, phone, email, delivery address, order contents, payment method you selected, device data, and messages you send.

3. Why it is used
${name} uses this information to fulfil orders, confirm delivery, prevent fraud, provide support, and meet tax or accounting duties. Marketing messages are sent only where you opted in or where the law allows.

4. What ${platform} processes
To host this store, ${platform} processes the same order and account records on ${name}'s instructions: storing them, displaying them in the merchant dashboard, and sending transactional notices the merchant enables. ${platform} may process technical logs (IP address, browser, dates) to keep the service secure and available. ${platform} does not sell customer lists.

5. Sharing
${name} may share details with delivery partners, payment providers the merchant uses, and professional advisers. ${platform} may share data with infrastructure vendors strictly to run the product, or if required by law. ${platform} will not use your order to market unrelated stores.

6. Retention
${name} keeps order records as long as needed for fulfilment, disputes, and legal retention. You can ask ${name} at ${contact} for access, correction, or deletion. ${platform} keeps hosted data while the store remains on ${platform} and for a limited backup period after closure.

7. Your rights
Depending on applicable law (including the Nigeria Data Protection Act where it applies), you may request access, correction, erasure, or restriction from ${name}. If ${name} does not respond, you may contact your data protection authority. ${platform} will assist ${name} with a valid request that ${name} submits through the dashboard.

8. Children
This store is not directed at children under 13. ${name} should not knowingly collect their data.

9. Changes
${name} may update this notice. The version on this page is current.

${platform} is not liable for ${name}'s privacy practices off this website (for example WhatsApp chats started by the merchant).

Contact the store: ${contact}.`,
    },
    {
      handle: "terms-of-service",
      title: "Terms of service",
      body: `${name} — Terms of service

Please read these terms before you order. They are a contract between you and ${name}. ${platform} is not a party to that contract.

1. The parties
${name} operates this store from ${city} and is the merchant of record for every product, price, tax, delivery promise, and after-sales duty. ${platform} licenses software that lets ${name} publish a storefront. ${platform} does not inspect goods, hold inventory, take title, or guarantee that ${name} will perform.

2. Orders
When you check out, you offer to buy from ${name}. ${name} may accept, refuse, or cancel an order if stock is unavailable, details look fraudulent, or payment cannot be confirmed. A cancelled order is a matter between you and ${name}.

3. Prices and payment
Prices are in the currency shown. You must pay using a method ${name} offers. Online checkout is collected by ${platform} for ${name}. Bank transfer (OPay, Palmpay, Moniepoint, and other banks or wallets), a payment link, or pay on delivery go to ${name} directly. ${name} remains the seller of the goods.

4. Accuracy
You confirm that your name, phone, and address are complete and that you are allowed to place the order. Failed delivery caused by wrong details may incur extra fees charged by ${name}.

5. Conduct
You may not abuse the store, scrape it, post unlawful content, or interfere with other customers. ${name} and ${platform} may suspend access to protect the service.

6. Intellectual property
Store content belongs to ${name} or its licensors. The ${platform} name, marks, and software belong to ${platform}. You may not copy either except as allowed by law.

7. No platform warranty
The storefront is provided by ${platform} on an “as available” basis. ${platform} does not warrant uninterrupted access, error-free checkout, or that ${name}'s catalogue is accurate. Outages, bugs, or third-party network failures do not make ${platform} liable for lost sales or delayed orders.

8. Limitation of liability
To the maximum extent permitted by law:
(a) ${name} is solely liable for products, descriptions, delivery, refunds, and customer support.
(b) ${platform}, its directors, staff, and contractors are not liable for any loss arising from your dealings with ${name}, including defective goods, non-delivery, misrepresentation, data ${name} exports, or WhatsApp conversations with ${name}.
(c) ${platform}'s aggregate liability for the software itself is limited to the hosting fees ${name} paid ${platform} in the three months before the claim, or ₦10,000, whichever is less.
(d) Neither party is liable for indirect or consequential loss, except for fraud or liability that cannot be excluded.

9. Indemnity
If you bring a claim against ${platform} because of a dispute with ${name}, you agree that ${name} (not ${platform}) is the correct defendant, and you will indemnify ${platform} for reasonable costs of defending a claim that should have been brought against ${name}.

10. Governing law
Your purchase contract with ${name} is governed by the laws applicable in ${city}, without prejudice to mandatory consumer rights. Disputes about ${platform}'s software are subject to the courts of Nigeria, unless a mandatory law says otherwise.

11. Changes
${name} may update store terms. ${platform} may update platform rules. Continued use is acceptance.

Questions about orders: ${contact}.
${platform} does not provide order support for this store.`,
    },
    {
      handle: "shipping-policy",
      title: "Delivery policy",
      body: `${name} — Delivery policy

${name} is responsible for packing and delivering your order. ${platform} does not ship, courier, or insure parcels and cannot track a package for you.

1. Origin
Orders are fulfilled by ${name} from ${city} unless a product says otherwise.

2. Timing
Delivery time depends on your location, stock, and the carrier ${name} chooses. Estimates on this site are not guarantees. After you order, ${name} should confirm dispatch using ${contact}.

3. Your duties
Provide a reachable phone number and a complete address. If you are unavailable, ${name} may charge for redelivery. Risk in the goods passes according to the arrangement ${name} makes with you (for example on handover to a rider or on delivery).

4. Inspection
Check the parcel on arrival. Report damage or shortage to ${name} within 48 hours with photos. Claims after that may be refused by ${name}.

5. Failed delivery
If an address is incomplete, a phone is switched off, or a rider is refused, extra fees set by ${name} may apply. ${platform} is not a courier and cannot reroute a delivery.

6. International
If ${name} ships outside its usual area, customs, duties, and delays are between you, ${name}, and the carrier.

7. Platform disclaimer
Missed, late, or lost deliveries are claims against ${name} only. You release ${platform} from shipping claims connected to this store.

Questions: ${contact}.`,
    },
    {
      handle: "contact-information",
      title: "Contact information",
      body: `${name} — Contact information

Store operator (seller)
${name}
Location: ${city}
Email: ${email}${phone ? `\nWhatsApp / phone: ${phone}` : ""}

Use the details above for orders, delivery, returns, and product questions. That conversation is with ${name}.

Platform provider (software only)
${platform} hosts this storefront. ${platform} is not ${name}, does not sell the products listed here, and does not provide customer-service for ${name}'s orders.

Send parcels and product questions to ${name}. Online checkout is collected by ${platform} for ${name}. ${name} still decides cancellations and whether a refund is due.

If you believe this store is impersonating a brand or selling unlawful goods, you may notify ${platform}. ${platform} may, but is not obliged to, suspend a store. That does not make ${platform} the seller or a party to your purchase.`,
    },
    {
      handle: "legal-notice",
      title: "Legal notice",
      body: `Legal notice — ${platform} hosted store

This website is an online store operated by ${name}. It is published using software provided by ${platform}.

1. Independent merchant
${name} is an independent business. Nothing on this site makes ${platform} a partner, agent, joint venturer, marketplace that takes title, or employer of ${name}. Product photos, prices, promises, and policies (except this notice) are set by ${name}.

2. No responsibility for store dealings
To the fullest extent permitted by law, ${platform} is not responsible for:
• the quality, safety, legality, or fitness of anything ${name} sells
• delivery, delay, loss, or damage in transit
• online checkout collected by ${platform} for ${name}, transfers (including OPay and other wallets), payment links, cash on delivery, or chargebacks on an order from ${name}
• refunds, warranties, or after-sales service
• statements ${name} makes on this site, WhatsApp, Instagram, or elsewhere
• tax, licensing, or regulatory compliance of ${name}
• content ${name} uploads, including images and video

3. Intermediary status
Where the law recognises hosting or mere-conduit protections, ${platform} relies on them. ${platform} does not authorise or endorse ${name}'s listings by providing the theme, checkout form, or WhatsApp button.

4. Suspension
${platform} may take a store offline for unpaid fees, abuse, legal risk, or operational reasons. Taking a store offline does not transfer ${name}'s contracts or liabilities to ${platform}.

5. Intellectual property complaints
Brand owners should contact ${name} first. ${platform} may remove content after a valid notice, without admitting liability and without becoming the merchant.

6. Limitation
${platform}'s liability arising from hosting this site is limited as described in the Terms of service. You agree to look solely to ${name} for any claim connected with a purchase.

7. Consumer rights
Nothing in this notice excludes rights that cannot be excluded under mandatory law. Those rights are exercised against ${name}, the seller.

8. Contact
Store dealings: ${contact}.
This notice is issued so customers and merchants understand that ${platform} is the technology provider, not the shop.`,
    },
  ];
  return policies;
}

export function policyByHandle(handle: string, shop: PolicyShop) {
  return defaultStorePolicies(shop).find((policy) => policy.handle === handle) ?? null;
}

export async function ensureStorePolicies(shop: Shop) {
  const generated = defaultStorePolicies(policyShopFrom(shop));
  const db = supabaseAdmin();
  const { data } = await db.from("policies").select("id, handle, body").eq("shop_id", shop.id);
  const have = new Map((data ?? []).map((row) => [row.handle, row]));
  await Promise.all(
    generated.map((policy) => {
      const existing = have.get(policy.handle);
      if (!existing) {
        return db.from("policies").insert({ shop_id: shop.id, ...policy });
      }
      const body = existing.body || "";
      const stalePaymentCopy = /Paystack|not your payment counterparty/.test(body);
      if (body.length < SHORT_BODY || stalePaymentCopy) {
        return db.from("policies").update({ title: policy.title, body: policy.body }).eq("id", existing.id);
      }
      return null;
    }),
  );
}

export function consented(value: unknown) {
  return value === true || value === "on" || value === "true" || value === "1";
}
