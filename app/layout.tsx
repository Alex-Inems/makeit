import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, Geist_Mono } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Yangaa — give your business a store of its own",
  description: "Create your online store in minutes. Showcase products, take orders, and get paid. Yangaa hosts the shop. You sell.",
  icons: {
    icon: [{ url: "/yangaa-logo.png", type: "image/png" }],
    shortcut: ["/yangaa-logo.png"],
    apple: "/admin/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-ink">{children}</body>
    </html>
  );
}
