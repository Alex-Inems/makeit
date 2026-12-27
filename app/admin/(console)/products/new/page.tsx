"use client";

import Link from "next/link";

const TYPES = [
  {
    href: "/admin/products/create?type=digital_product",
    title: "Digital Product",
    description:
      "Sell your knowledge and creativity effortlessly with digital products from ebooks, templates, printables, and more that customers can access instantly.",
  },
  {
    href: "/admin/products/create?type=ticket_product",
    title: "Ticket & Masterclass",
    description:
      "Sell tickets for events, webinars, masterclasses, workshops, and more while seamlessly managing access for online, hybrid, and in-person attendees.",
  },
  {
    href: "/admin/products/create?type=service_product",
    title: "Service",
    description:
      "Sell your services as a product, including coaching, consulting, design, counseling, and more, and get paid for your expertise.",
  },
  {
    href: "/admin/products/create?type=subscription_product",
    title: "Subscription",
    description: "Sell recurring payment subscriptions for your product or service and easily manage customer access.",
  },
  {
    href: "/admin/products/create?type=physical_product",
    title: "Physical Product",
    description:
      "Sell physical products like fashion, beauty items, accessories, and more. Collect customer shipping details in one place and handle delivery your way.",
  },
  {
    href: "/admin/products/create?type=booking_product",
    title: "Bookings",
    description:
      "Sell services like consultations and coaching sessions with automated scheduling, calendar integration, and reminders to keep appointments on track.",
  },
  {
    href: "/admin/products/create?type=bundle_product",
    title: "Bundle",
    description:
      "Sell digital products in tiered bundles, each with its own price, description, and file access. Let customers choose the tier that suits them best and increase your product's value per sale.",
  },
  {
    href: "/admin/products/create?type=course_product",
    title: "Course (Hosted on Yangaa)",
    badge: "PRO",
    description:
      "Sell course products and turn your knowledge into income by offering engaging video, audio, and interactive lessons that learners can watch or download after purchase.",
  },
  {
    href: "/admin/products/create?type=stream_product",
    title: "Stream online only video/audio",
    badge: "PRO",
    description:
      "Sell a single video or audio file viewers can watch online while keeping your content secure and non-downloadable. Great for replays, webinar recordings, movies, podcasts, and more.",
  },
  {
    href: "/admin/products/create?type=flexible_subscription",
    title: "Flexible Subscription",
    badge: "PRO",
    description:
      "Sell flexible payment plans for high-ticket products, allowing customers to choose their first payment amount while the remaining balance is split into installments.",
  },
  {
    href: "/admin/products/create?type=community_product",
    title: "Community",
    badge: "TURBO",
    description: "Sell access to your community with tiered membership plans. Members get ongoing access to exclusive content, spaces, and events.",
  },
  {
    href: "/admin/products/create?type=membership_course",
    title: "Membership Course (Hosted on Yangaa) [BETA]",
    badge: "TURBO",
    description:
      "Sell membership courses on Yangaa and give learners ongoing access to exclusive content. Access is lost when they cancel their subscription.",
  },
];

export default function NewProductPage() {
  return (
    <div>
      <h1 className="mb-5 flex items-center gap-2 text-[28px] font-semibold tracking-tight text-[#1d2433]">
        Select a Product Type
        <svg viewBox="0 0 256 256" className="h-5 w-5 fill-[#98a2b3]" aria-hidden>
          <path d="M239.18,97.26A16.38,16.38,0,0,0,224.92,86l-59-4.76L143.14,26.15a16.36,16.36,0,0,0-30.27,0L90.11,81.23,31.08,86a16.46,16.46,0,0,0-9.37,28.86l45,38.83L53,211.75a16.38,16.38,0,0,0,24.5,17.82L128,198.49l50.53,31.08A16.4,16.4,0,0,0,203,211.75l-13.76-58.07,45-38.83A16.43,16.43,0,0,0,239.18,97.26Zm-15.34,5.47-48.7,42a8,8,0,0,0-2.56,7.91l14.88,62.8a.37.37,0,0,1-.17.48c-.18.14-.23.11-.38,0l-54.72-33.65a8,8,0,0,0-8.38,0L69.09,215.94c-.15.09-.19.12-.38,0a.37.37,0,0,1-.17-.48l14.88-62.8a8,8,0,0,0-2.56-7.91l-48.7-42c-.12-.1-.23-.19-.13-.5s.18-.27.33-.29l63.92-5.16A8,8,0,0,0,103,91.86l24.62-59.61c.08-.17.11-.25.35-.25s.27.08.35.25L153,91.86a8,8,0,0,0,6.75,4.92l63.92,5.16c.15,0,.24,0,.33.29S224,102.63,223.84,102.73Z" />
        </svg>
      </h1>
      <div className="grid gap-4 md:grid-cols-2">
        {TYPES.map((item) => (
          <Link key={item.title} href={item.href} className="rounded-2xl border border-[#ece7f2] bg-white p-5 hover:border-[#ff751f]">
            {item.badge ? (
              <span className="mb-2 inline-flex rounded bg-[#1d2433] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">{item.badge}</span>
            ) : null}
            <h2 className="text-[18px] font-semibold text-[#1d2433]">{item.title}</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#667085]">{item.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
