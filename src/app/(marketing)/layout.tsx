import { BookCallModal } from "@/components/booking/book-call-modal";
import { BloomChat } from "@/components/bloom/bloom-chat";
import type { Metadata } from "next";
import { siteUrl } from "@/lib/env";
import { body, display } from "@/lib/fonts";

// Separate root layout: the landing page carries its own stylesheet and is kept
// isolated from Tailwind's reset used by the app. Moving between root layouts
// is a full page load, so the two never mix.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Visibloom",
    url: "/",
    title: "Visibloom — Be the business AI recommends",
    description: "Make sure ChatGPT, Gemini, Perplexity and Google's AI recommend your business, and get a website AI can quote.",
  },
  title: "Visibloom — Be the business AI recommends",
  description:
    "When customers ask ChatGPT, Gemini, Perplexity or Google's AI for the best local business, Visibloom makes sure it's your name that comes up.",
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        <BookCallModal />
        <BloomChat />
      </body>
    </html>
  );
}
