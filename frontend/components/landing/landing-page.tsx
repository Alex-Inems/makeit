import Link from "next/link";
import { BenefitSteps } from "@/components/landing/benefit-steps";
import { InboxPhone, WhatsAppPhone } from "@/components/landing/demo-phones";
import { HeroChat } from "@/components/landing/hero-chat";
import { LandingFaq } from "@/components/landing/landing-faq";
import { LandingNav } from "@/components/landing/landing-nav";
import { Reveal } from "@/components/landing/reveal";
import { SalesCount } from "@/components/landing/sales-count";
import { GoogleSignInButton } from "@/components/admin/google-sign-in";
import { MakeitMark } from "@/components/admin/icons";
import "./landing.css";

const STEPS = [
  {
    n: "01",
    title: "Visit your store",
    text: "Share your unique store link anywhere. Instagram, WhatsApp, Facebook, or directly with customers.",
  },
  {
    n: "02",
    title: "Shop your products",
    text: "Customers browse your catalogue, view product images, check prices, and explore what you offer.",
  },
  {
    n: "03",
    title: "Place an order",
    text: "Customers select what they want, proceed to checkout, and complete their purchase through your online store.",
  },
];

const CATEGORIES = [
  { title: "Fashion & Clothing", text: "Showcase collections, sizes, colours, and new arrivals.", image: "/landing/look-fashion.jpg" },
  { title: "Beauty & Skincare", text: "Display your products and make it easier for customers to find their favourites.", image: "/landing/look-beauty.jpg" },
  { title: "Electronics & Gadgets", text: "Organise your catalogue and present product details clearly.", image: "/landing/gadgets.jpg" },
  { title: "Food & Lifestyle", text: "Give customers an easy way to explore your offerings and place orders.", image: "/landing/look-grocery.jpg" },
  { title: "Digital Products", text: "Sell digital products and make them available to customers online.", image: "/landing/look-digital.jpg" },
  { title: "And much more", text: "If you have something to sell, you can give it a store.", image: "/landing/look-rail.jpg" },
];

function PlanCheck() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path d="M4.4 8.1 6.8 10.4 11.6 5.5" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PillMark() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <rect x="3" y="10" width="3" height="7" rx="1" fill="currentColor" />
      <rect x="8.5" y="6" width="3" height="11" rx="1" fill="currentColor" />
      <rect x="14" y="3" width="3" height="14" rx="1" fill="currentColor" />
    </svg>
  );
}

const SETUP = ["Create your account.", "Set up your store.", "Add your products.", "Share your store link.", "Start receiving orders."];

export function LandingPage() {
  return (
    <div className="land">
      <LandingNav />

      <main>
        <section className="land-hero">
          <figure className="land-hero-media">
            <img src="/landing/hero-girls.jpg" alt="Happy friends laughing together outdoors" />
          </figure>
          <div className="land-hero-inner">
            <div className="land-hero-copy">
              <h1>Give your business a store of its own.</h1>
              <p>
                Create your online store in minutes. Showcase your products, let customers shop at their convenience, and
                receive orders directly from your website.
              </p>
              <p className="land-hero-kicker">No coding. No complicated setup. No waiting around in the DMs.</p>
              <div className="land-hero-actions">
                <Link href="/dashboard/signup" className="land-btn land-btn-primary">
                  Create your free store
                </Link>
                <a href="#how-it-works" className="land-btn land-btn-secondary">
                  Explore how it works
                </a>
              </div>
              <GoogleSignInButton from="signup" className="land-btn land-google" />
              <HeroChat />
              <p className="land-hero-ready">Your store is ready when your customers are.</p>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="land-steps-section">
          <div className="land-container">
            <Reveal className="land-head land-head-center">
              <span className="land-pill"><PillMark />Visit. Shop. Order.</span>
              <h2>From browsing to buying. Without the back-and-forth.</h2>
              <p>
                Your customers should not have to ask for every price, available option, or product detail. Give them a
                place where they can discover what you sell, explore your products, and order whenever they are ready.
              </p>
            </Reveal>
            <div className="land-step-grid">
              {STEPS.map((step, index) => (
                <Reveal key={step.n} className="land-step-card" delay={index * 80}>
                  <span>{step.n}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </Reveal>
              ))}
            </div>
            <p className="land-steps-note">You focus on your business. Your store handles the shopping experience.</p>
          </div>
        </section>

        <section id="features" className="land-features">
          <div className="land-container">
            <Reveal className="land-head land-head-center">
              <span className="land-pill"><PillMark />Everything you need to sell online</span>
              <h2>One platform. Your entire online selling experience.</h2>
            </Reveal>
            <div className="land-feature-grid">
              <Reveal className="land-feature land-feature-wide land-feature-store">
                <div className="land-feature-text">
                  <div>
                    <h3>
                      Your own online storefront
                      <span> ready when customers are</span>
                    </h3>
                    <p>
                      Create a professional online store that reflects your business. Add your brand identity, customise
                      your storefront, and give customers a proper place to shop.
                    </p>
                  </div>
                  <span className="land-tag">Yangaa storefront</span>
                </div>
                <div className="land-storefront">
                  <div className="land-store-bar">
                    <span>Ada’s Atelier</span>
                    <span>Shop</span>
                  </div>
                  <img src="/landing/store-banner.jpg" alt="Clothing boutique with dresses and folded garments on open rails" />
                  <div className="land-store-grid">
                    <figure>
                      <img src="/landing/product-ankara.jpg" alt="Woman wearing a red and yellow Ankara dress" />
                      <figcaption>Ankara dress · ₦18,000</figcaption>
                    </figure>
                    <figure>
                      <img src="/landing/product-tote.jpg" alt="Tan canvas tote bag against a grey wall" />
                      <figcaption>Canvas tote · ₦9,500</figcaption>
                    </figure>
                  </div>
                </div>
              </Reveal>

              <Reveal className="land-feature land-feature-pay">
                <div className="land-feature-copy">
                  <span className="land-label">Yangaa payments</span>
                  <h3>
                    Let customers pay
                    <span> without the back-and-forth</span>
                  </h3>
                </div>
                <div className="land-pay-card">
                  <div>
                    <span>Card checkout</span>
                    <strong>Paystack</strong>
                  </div>
                  <div>
                    <span>Bank transfer</span>
                    <strong>₦18,000</strong>
                  </div>
                  <div>
                    <span>Pay on delivery</span>
                    <strong>Available</strong>
                  </div>
                </div>
              </Reveal>

              <Reveal className="land-feature land-feature-chat land-feature-dm" delay={80}>
                <div className="land-feature-copy">
                  <span className="land-label">WhatsApp-connected selling</span>
                  <h3>
                    Keep the chat
                    <span> one tap away</span>
                  </h3>
                </div>
                <WhatsAppPhone />
              </Reveal>

              <Reveal className="land-feature land-feature-wide land-feature-wide-flip">
                <InboxPhone />
                <div className="land-feature-text">
                  <div>
                    <span className="land-tag">Orders, organised</span>
                    <h3>
                      Keep every order
                      <span> in one dashboard</span>
                    </h3>
                    <p>
                      Keep track of incoming orders, monitor their progress, and manage your sales from one central
                      dashboard.
                    </p>
                  </div>
                </div>
              </Reveal>

              <Reveal className="land-feature">
                <div className="land-feature-copy">
                  <span className="land-label">Products that sell themselves</span>
                  <h3>
                    Show the details
                    <span> customers need to buy</span>
                  </h3>
                </div>
                <img className="land-feature-media" src="/landing/look-beauty.jpg" alt="Beauty products arranged for a shop catalogue" />
              </Reveal>

              <Reveal className="land-feature" delay={80}>
                <div className="land-feature-copy">
                  <span className="land-label">Know your customers</span>
                  <h3>
                    Keep order history
                    <span> in one place</span>
                  </h3>
                </div>
                <div className="land-orders-float">
                  <div>
                    <span>Ada O.</span>
                    <strong>Paid · ₦18,000</strong>
                  </div>
                  <div>
                    <span>Tunde K.</span>
                    <strong>Packed · ₦9,500</strong>
                  </div>
                  <div>
                    <span>Chioma E.</span>
                    <strong>Delivered · ₦5,000</strong>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="why-makeit" className="land-benefits">
          <div className="land-container">
            <Reveal className="land-head">
              <span className="land-pill"><PillMark />Why Yangaa</span>
              <h2>
                Less back-and-forth.
                <span>More completed orders.</span>
              </h2>
            </Reveal>
            <div className="land-benefit-grid">
              <Reveal className="land-benefit land-benefit-time">
                <BenefitSteps />
                <h3>Visit. Shop. Order. Share one store link anywhere.</h3>
              </Reveal>
              <Reveal className="land-benefit land-benefit-photo" delay={60}>
                <img src="/landing/look-portrait.jpg" alt="" />
                <div>
                  <span className="land-chip">Paid today</span>
                  <p>
                    <SalesCount value={130200} />
                  </p>
                  <h3>See sales in one place.</h3>
                </div>
              </Reveal>
              <Reveal className="land-benefit land-benefit-phone" delay={120}>
                <h3>Create the store. Add products. Start selling.</h3>
                <div className="land-mini-store" aria-hidden="true">
                  <span>Ada’s Atelier</span>
                  <img src="/landing/product-ankara.jpg" alt="" />
                  <strong>Ankara dress · ₦18,000</strong>
                </div>
              </Reveal>
              <Reveal className="land-benefit land-benefit-photo" delay={180}>
                <img src="/landing/look-plate.jpg" alt="" />
                <div className="land-toast">
                  <strong>Payment received</strong>
                  <span>₦5,000 from Ada via shop link</span>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="whatsapp" className="land-dms">
          <div className="land-container land-dms-inner">
            <Reveal className="land-head">
              <span className="land-pill"><PillMark />Beyond social media</span>
              <h2>Stop selling only in the DMs.</h2>
              <p>
                Your Instagram page gets attention. Your WhatsApp gets enquiries. Give your products a home beyond social
                media.
              </p>
              <Link href="/dashboard/signup" className="land-btn land-btn-primary">
                Create your store for free
              </Link>
            </Reveal>
            <Reveal className="land-dms-card">
              <p>With Yangaa, you get:</p>
              <ul>
                <li>A dedicated online store.</li>
                <li>A shareable store link.</li>
                <li>A product catalogue customers can browse anytime.</li>
                <li>An easier way to receive orders.</li>
                <li>A central place to manage your business.</li>
              </ul>
              <span>Your social media brings people in. Your store gives them somewhere to shop.</span>
            </Reveal>
          </div>
        </section>

        <section id="categories" className="land-cats">
          <div className="land-container">
            <Reveal className="land-head land-head-center">
              <span className="land-pill"><PillMark />Built for sellers</span>
              <h2>Built for businesses ready to sell better.</h2>
              <p>Whether you are selling one product or managing a growing catalogue, Yangaa gives you the tools to take your business online.</p>
            </Reveal>
            <div className="land-cat-grid">
              {CATEGORIES.map((item, index) => (
                <Reveal key={item.title} className="land-cat" delay={index * 50}>
                  <img src={item.image} alt="" />
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="setup" className="land-setup">
          <div className="land-container land-setup-inner">
            <Reveal className="land-head">
              <span className="land-pill"><PillMark />Get started</span>
              <h2>Your business deserves a better way to sell.</h2>
              <p>
                You can create your account, set up the store, add products, share the link, and start receiving orders.
                All in one place.
              </p>
              <div className="land-setup-actions">
                <Link href="/dashboard/signup" className="land-btn land-btn-primary">
                  Create your free store
                </Link>
                <GoogleSignInButton from="signup" className="land-btn land-google" />
              </div>
            </Reveal>
            <ol className="land-setup-list">
              {SETUP.map((item, index) => (
                <Reveal key={item} delay={index * 60}>
                  <li>
                    <span>{index + 1}</span>
                    {item}
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        <section id="pricing" className="land-pricing">
          <div className="land-container land-pricing-inner">
            <Reveal className="land-head land-head-center">
              <span className="land-pill"><PillMark />Pricing</span>
              <h2>A plan for every stage of your store</h2>
              <p>Try Max or Scale free for 7 days. Cancel anytime before your trial ends.</p>
            </Reveal>
            <div className="land-plan-grid">
              <Reveal className="land-plan">
                <div className="land-plan-head">
                  <span className="land-plan-tag">Free</span>
                  <p className="land-plan-price">
                    <strong>$0</strong>
                    <span>/month</span>
                  </p>
                  <p className="land-plan-note">Free forever</p>
                  <p className="land-plan-desc">Start free and upgrade whenever you need more.</p>
                </div>
                <div className="land-plan-body">
                  <ul>
                    <li><PlanCheck />10 active products</li>
                    <li><PlanCheck />1 image per product</li>
                    <li><PlanCheck />Create and manage products</li>
                    <li><PlanCheck />Manual payments</li>
                    <li><PlanCheck />Automatic local payments</li>
                    <li><PlanCheck />2 automations</li>
                  </ul>
                  <Link href="/dashboard/signup" className="land-plan-cta">
                    Start for free
                  </Link>
                </div>
              </Reveal>
              <Reveal className="land-plan land-plan-featured" delay={70}>
                <div className="land-plan-head">
                  <span className="land-plan-tag">Max</span>
                  <p className="land-plan-price">
                    <strong>$20</strong>
                    <span>/month</span>
                  </p>
                  <p className="land-plan-note">or $204/year, save 15%</p>
                  <p className="land-plan-desc">For small businesses with staff and growing needs.</p>
                </div>
                <div className="land-plan-body">
                  <ul>
                    <li><PlanCheck />Everything in Free +</li>
                    <li><PlanCheck />Unlimited products and images</li>
                    <li><PlanCheck />Yangaa AI sales agent</li>
                    <li><PlanCheck />Invoices, receipts and discounts</li>
                    <li><PlanCheck />Custom domain name</li>
                    <li><PlanCheck />Yangaa POS app</li>
                    <li><PlanCheck />3 staff accounts</li>
                  </ul>
                  <Link href="/dashboard/signup" className="land-plan-cta">
                    Start 7-day free trial
                  </Link>
                </div>
              </Reveal>
              <Reveal className="land-plan" delay={140}>
                <div className="land-plan-head">
                  <span className="land-plan-tag">Scale</span>
                  <p className="land-plan-price">
                    <strong>$40</strong>
                    <span>/month</span>
                  </p>
                  <p className="land-plan-note">or $360/year, save 25%</p>
                  <p className="land-plan-desc">For growing businesses with a small team & multiple locations.</p>
                </div>
                <div className="land-plan-body">
                  <ul>
                    <li><PlanCheck />Everything in Max +</li>
                    <li><PlanCheck />Customer chat inbox</li>
                    <li><PlanCheck />International payments</li>
                    <li><PlanCheck />Business analytics</li>
                    <li><PlanCheck />Multiple business locations</li>
                    <li><PlanCheck />Remove Yangaa branding</li>
                    <li><PlanCheck />5 staff accounts</li>
                  </ul>
                  <Link href="/dashboard/signup" className="land-plan-cta">
                    Start 7-day free trial
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="faq" className="land-faq">
          <div className="land-container land-faq-inner">
            <Reveal className="land-faq-side">
              <div className="land-head">
                <span className="land-pill"><PillMark />FAQs</span>
                <h2>Frequently asked questions</h2>
              </div>
              <Link href="/dashboard/signup" className="land-btn land-btn-primary">
                Get started
              </Link>
            </Reveal>
            <Reveal>
              <LandingFaq />
            </Reveal>
          </div>
        </section>

        <section className="land-cta">
          <Reveal className="land-cta-card">
            <span className="land-cta-pill"><PillMark />Visit. Shop. Order.</span>
            <h2>
              Your customers are ready to shop.
              <span>Give them a store to visit.</span>
            </h2>
            <p>Stop making every sale start with a conversation. Create your online store, showcase what you sell, and let customers shop at their convenience.</p>
            <div className="land-setup-actions">
              <Link href="/dashboard/signup" className="land-btn land-btn-primary">
                Create your free store
              </Link>
              <GoogleSignInButton from="signup" className="land-btn land-google" />
            </div>
            <p className="land-cta-note">No coding. No complicated setup. Just a better way to sell online.</p>
          </Reveal>
        </section>
      </main>

      <footer className="land-footer">
        <div className="land-container land-footer-inner">
          <div className="land-footer-brand">
            <Link href="/" className="land-brand">
              <MakeitMark fill="#1E40AF" />
              Yangaa
            </Link>
            <p>Everything you need to sell online. All in one place.</p>
          </div>
          <nav className="land-footer-cols" aria-label="Footer">
            <div>
              <h2>Platform</h2>
              <a href="#features">Products</a>
              <a href="#features">Features</a>
              <a href="#pricing">Pricing</a>
              <a href="#faq">Resources</a>
            </div>
            <div>
              <h2>Company</h2>
              <a href="#why-makeit">About us</a>
              <a href="#faq">Blog</a>
              <a href="#faq">Contact</a>
            </div>
            <div>
              <h2>Support</h2>
              <a href="#faq">Help centre</a>
              <a href="#faq">FAQs</a>
              <Link href="/dashboard/login">Contact support</Link>
            </div>
            <div>
              <h2>Legal</h2>
              <Link href="/privacy">Privacy policy</Link>
              <Link href="/terms">Terms of service</Link>
            </div>
          </nav>
        </div>
        <div className="land-container land-footer-bottom">
          <p>© 2026 Yangaa. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
