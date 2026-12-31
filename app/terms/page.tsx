import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { LEGAL_EMAIL, LEGAL_ENTITY } from "@/lib/brand";

export const metadata: Metadata = { title: "Terms of service — Yangaa" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service">
      <p>
        These terms are between you and {LEGAL_ENTITY} for use of Yangaa. A purchase on a store is a contract with that
        store, not with {LEGAL_ENTITY}. The store sets the goods, the price, delivery, and returns. Yangaa provides the
        software. For online checkout, {LEGAL_ENTITY} collects the payment for the store. The price a customer sees
        includes the store’s price, Yangaa’s fee, and the payment company’s fee. The store receives the price it entered.
      </p>
      <h2 className="text-xl font-semibold text-ink">Accounts</h2>
      <p>
        You may open a merchant account with email, phone, password, or Google. You must use an account you control, keep
        the login safe, and give accurate details. You must be able to form a contract. Yangaa is not for children.
      </p>
      <h2 className="text-xl font-semibold text-ink">Selling</h2>
      <p>
        You are responsible for your products, descriptions, prices, stock, delivery, customer messages, and the taxes
        and licences your business needs. You must not sell unlawful goods, infringe someone else’s rights, or misuse
        customer data. We may suspend a store that breaks these terms or puts buyers, other sellers, or the platform at
        risk. Suspension does not move your customer contracts onto {LEGAL_ENTITY}.
      </p>
      <h2 className="text-xl font-semibold text-ink">Payments</h2>
      <p>
        Online payments are in naira. The customer pays the total shown at checkout. That total already includes Yangaa’s
        fee and the card or transfer fee charged by the payment company. The payment company deducts its fee from the amount
        Yangaa collects. The store is paid the price it entered, plus shipping and tax. Payouts go to the bank the store adds.
        Refunds of an online payment come from the platform balance after the store approves the refund. Pay on delivery is
        arranged by the store.
      </p>
      <h2 className="text-xl font-semibold text-ink">Liability</h2>
      <p>
        The software is provided as available. To the extent the law allows, {LEGAL_ENTITY} is not liable for a store’s
        goods, delivery, or statements. Liability for the software itself is limited to the fees that store paid Yangaa
        in the three months before the claim, or ₦10,000, whichever is less. This does not limit liability that Nigerian
        law does not allow to be limited, including fraud.
      </p>
      <h2 className="text-xl font-semibold text-ink">Law</h2>
      <p>
        These terms are governed by the laws of the Federal Republic of Nigeria. Personal data is handled as described in
        the privacy policy. Questions: {LEGAL_EMAIL}.
      </p>
    </LegalPage>
  );
}