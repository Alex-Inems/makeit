import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans, Fraunces, Geist_Mono, Instrument_Sans, Inter, Manrope, Outfit, Poppins } from "next/font/google";
import { CookieNotice } from "@/components/legal/cookie-notice";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const ukemaSerif = Fraunces({
  variable: "--font-ukema-serif",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const ukemaSans = Outfit({
  variable: "--font-ukema-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const orisisSans = Poppins({
  variable: "--font-orisis",
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
});

export const metadata: Metadata = {
  title: "Yangaa — give your business a store of its own",
  description: "Create your online store in minutes. Showcase products, take orders, and get paid. Yangaa hosts the shop. You sell.",
  icons: {
    icon: [{ url: "/yangaa-logo.png", type: "image/png" }],
    shortcut: ["/yangaa-logo.png"],
    apple: "/dashboard/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} ${geistMono.variable} ${dmSans.variable} ${manrope.variable} ${instrument.variable} ${ukemaSerif.variable} ${ukemaSans.variable} ${orisisSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-ink">
        {children}
        <CookieNotice />
      </body>
    </html>
  );
}
