import type { Metadata } from "next";
import { body, display } from "@/lib/fonts";

// Separate root layout: the landing page carries its own stylesheet and is kept
// isolated from Tailwind's reset used by the app. Moving between root layouts
// is a full page load, so the two never mix.
export const metadata: Metadata = {
  title: "Visibloom — Be the business AI recommends",
  description:
    "When customers ask ChatGPT, Gemini, Perplexity or Google's AI for the best local business, Visibloom makes sure it's your name that comes up.",
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
