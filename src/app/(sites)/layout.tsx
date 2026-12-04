import type { Metadata, Viewport } from "next";
import { siteFontVars } from "@/lib/sites/fonts";
import "./sites.css";
import "./compose.css";
import "./compose3d.css";

export const metadata: Metadata = { robots: { index: true, follow: true } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function SitesLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={siteFontVars}>
      <body>{children}</body>
    </html>
  );
}
