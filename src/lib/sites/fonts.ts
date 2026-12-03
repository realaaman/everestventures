import { Bricolage_Grotesque, DM_Sans, Fraunces, Instrument_Serif, Inter_Tight, Plus_Jakarta_Sans } from "next/font/google";

// Only the fonts a template uses are downloaded (preload off: one page uses one design).
export const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--f-instrument", preload: false });
export const interTight = Inter_Tight({ subsets: ["latin"], variable: "--f-inter-tight", preload: false });
export const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--f-jakarta", preload: false });
export const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-bricolage", preload: false });
export const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--f-fraunces", preload: false, axes: ["SOFT", "opsz"] });
export const dmSans = DM_Sans({ subsets: ["latin"], variable: "--f-dm-sans", preload: false });

export const siteFontVars = [instrument, interTight, jakarta, bricolage, fraunces, dmSans].map((f) => f.variable).join(" ");
