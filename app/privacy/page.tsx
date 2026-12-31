import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { LEGAL_EMAIL, LEGAL_ENTITY } from "@/lib/brand";

export const metadata: Metadata = { title: "Privacy policy — Yangaa" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        This notice explains how {LEGAL_ENTITY} handles personal data on Yangaa. Yangaa is the store software.{" "}
        {LEGAL_ENTITY} runs merchant accounts, the waitlist, and online payments collected for a store. Each store is the
        seller and decides how it uses its own customer records to fulfil orders.
      </p>
      <h2 className="text-xl font-semibold text-ink">What we collect</h2>
      <p>
        Merchant accounts: name, email, phone, shop name, and, if you use Google sign-in, the email, name, and profile
        details Google sends so we can recognise you. We do not sell Google user data and we do not use it for
        advertising. Waitlist: name, email, phone, and whether you already sell. Customers of a store: name, phone,
        email, delivery address, order contents, the payment method chosen, and messages. Technical data: IP address,
        browser, and pages opened. Card numbers are entered on the payment page and are not stored on Yangaa.
      </p>
      <h2 className="text-xl font-semibold text-ink">Why we use it</h2>
      <p>
        We use data to perform a contract: opening a store, taking an order, collecting an online payment, and paying a
        store its share. We use it where the law requires, including tax, accounting, and a lawful request. We use a
        legitimate interest for security, fraud checks, and keeping the service available, after weighing that interest
        against your rights. We rely on consent for the waitlist, marketing email, and optional visit cookies. You can
        withdraw consent at any time. Withdrawal does not undo processing that was already lawful.
      </p>
      <h2 className="text-xl font-semibold text-ink">Who else receives it</h2>
      <p>
        A store sees its own customers in its dashboard. The payment company on the checkout page handles the card or
        transfer. Hosting, database, and email providers run the service, and Google is used only if you sign in with
        Google. Some of that work happens outside Nigeria, only as far as needed to run Yangaa or complete a payment. We
        do not sell personal data.
      </p>
      <h2 className="text-xl font-semibold text-ink">How long we keep it</h2>
      <p>
        Account and order records stay while they can be disputed and for as long as Nigerian law requires. Waitlist
        details stay until launch contact is finished or you ask us to delete them. The cookie choice lasts six months.
        Backups are kept for a limited period after a store closes.
      </p>
      <h2 className="text-xl font-semibold text-ink">Your rights</h2>
      <p>
        You can ask whether we hold your data, for a copy, for a correction, or for deletion of what the law does not
        require us to keep. You can stop marketing email from the unsubscribe link in the message, or from your account
        on a store. Order receipts can still be sent. Write to {LEGAL_EMAIL}. A request about a particular order should
        also go to that store. If you are not satisfied, you can complain to the Nigeria Data Protection Commission.
      </p>
      <h2 className="text-xl font-semibold text-ink">Children, security, and breaches</h2>
      <p>
        Yangaa is not directed at children. Do not open a merchant account or join the waitlist if you are under 18. We
        protect personal data with access controls and encrypted connections. If a breach puts your details at risk, we
        tell you and the Nigeria Data Protection Commission when the law requires it.
      </p>
    </LegalPage>
  );
}
