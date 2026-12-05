import { BookCallModal } from "@/components/booking/book-call-modal";
import type { Metadata } from "next";
import { siteUrl } from "@/lib/env";
import { body, display } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Visibloom", template: "%s · Visibloom" },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} antialiased`}>
      <body className="min-h-dvh bg-cream text-ink font-body">
        {children}
        <BookCallModal />
      </body>
    </html>
  );
}
