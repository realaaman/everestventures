import { Inter, Space_Grotesk } from "next/font/google";

export const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
});

export const body = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});
