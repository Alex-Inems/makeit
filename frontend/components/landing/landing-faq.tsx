"use client";

import { useState } from "react";

const ITEMS = [
  {
    q: "What is Yangaa?",
    a: "Yangaa is an e-commerce platform that helps businesses create online stores, showcase products, accept payments, and manage orders from one place.",
  },
  {
    q: "Do I need a website to use Yangaa?",
    a: "No. You can create your online store directly on Yangaa without hiring a developer or building a website from scratch.",
  },
  {
    q: "How long does it take to create a store?",
    a: "You can create your store in a few minutes. Add your business details, upload products, customise your storefront, and share your store link.",
  },
  {
    q: "Can customers order without messaging me?",
    a: "Yes. Customers can visit your storefront, browse your products, select what they want, and place orders through your online store.",
  },
  {
    q: "Can I sell physical and digital products?",
    a: "Yes. Yangaa supports physical and digital product listings. One login can run one physical store and one digital store.",
  },
  {
    q: "How do I receive payments?",
    a: "You can accept online payments through the payment options supported on the platform, including Paystack, transfer, and pay on delivery.",
  },
  {
    q: "Can I manage my orders?",
    a: "Yes. Your dashboard gives you a central place to view and manage your orders and customers.",
  },
  {
    q: "Is Yangaa free?",
    a: "Free is $0. Max is $20/month or $204/year, and Scale is $40/month or $360/year. Max and Scale include a 7-day free trial.",
  },
  {
    q: "Can I share my store on WhatsApp and Instagram?",
    a: "Absolutely. Your store has a shareable link you can distribute across your social media platforms, WhatsApp, and other channels.",
  },
  {
    q: "Do I need technical knowledge?",
    a: "No. Yangaa is designed to make setting up and managing an online store simple, even if you have never built a website before.",
  },
];

export function LandingFaq() {
  const [open, setOpen] = useState(0);

  return (
    <div className="land-faq-list">
      {ITEMS.map((item, index) => {
        const expanded = open === index;
        return (
          <div key={item.q} className={`land-faq-item${expanded ? " is-open" : ""}`}>
            <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? -1 : index)}>
              {item.q}
              <i aria-hidden="true">{expanded ? "–" : "+"}</i>
            </button>
            <div className="land-faq-a">
              <div>
                <p>{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
