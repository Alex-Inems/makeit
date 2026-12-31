import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { LEGAL_ENTITY } from "@/lib/brand";

export const metadata: Metadata = { title: "Cookie policy — Yangaa" };

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie policy">
      <p>
        Yangaa uses cookies on its own site and on stores it hosts. A cookie is a small file the browser keeps so the
        site can remember you. Essential cookies are used because you ask the site to sign you in or take an order.
        Optional cookies wait for your choice. {LEGAL_ENTITY} operates Yangaa.
      </p>
      <h2 className="text-xl font-semibold text-ink">Essential</h2>
      <p>
        Sign-in and session cookies keep a merchant or customer logged in. The cart cookie remembers items before
        checkout. A store cookie keeps you on the right shop. A short-lived cookie remembers that the entrance screen
        has already played. Security cookies support Google sign-in. The site does not work as a shop without these.
        Choosing Essential only leaves them on.
      </p>
      <h2 className="text-xl font-semibold text-ink">Optional</h2>
      <p>
        If you choose Accept all, a first-party cookie named makeit_guest lets a store count pages opened that day. It is
        not an advertising cookie. We do not load a third-party ad network. The payment page may set its own cookies
        after you leave Yangaa to pay.
      </p>
      <h2 className="text-xl font-semibold text-ink">Your choice</h2>
      <p>
        The notice offers Essential only and Accept all with the same ease. The choice is stored in a cookie named
        yangaa_cookies for six months. To choose again, clear cookies for this site and reload. Rejecting optional
        cookies does not block browsing, an account, or checkout.
      </p>
    </LegalPage>
  );
}
