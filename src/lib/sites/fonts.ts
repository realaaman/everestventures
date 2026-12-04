import {
  Archivo, Bricolage_Grotesque, Cormorant_Garamond, DM_Sans, DM_Serif_Display, Fraunces, Fredoka, Instrument_Serif, Inter_Tight, Manrope,
  Outfit, Playfair_Display, Plus_Jakarta_Sans, Sora, Space_Grotesk, Syne, Unbounded,
} from "next/font/google";

// Only the fonts a design uses are downloaded (preload off: one page uses one design).
export const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--f-instrument", preload: false });
export const interTight = Inter_Tight({ subsets: ["latin"], variable: "--f-inter-tight", preload: false });
export const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--f-jakarta", preload: false });
export const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-bricolage", preload: false });
export const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--f-fraunces", preload: false, axes: ["SOFT", "opsz"] });
export const dmSans = DM_Sans({ subsets: ["latin"], variable: "--f-dm-sans", preload: false });
export const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--f-cormorant", preload: false });
export const syne = Syne({ subsets: ["latin"], variable: "--f-syne", preload: false });
export const archivo = Archivo({ subsets: ["latin"], variable: "--f-archivo", preload: false, axes: ["wdth"] });
export const manrope = Manrope({ subsets: ["latin"], variable: "--f-manrope", preload: false });
export const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--f-space", preload: false });
export const dmSerif = DM_Serif_Display({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--f-dmserif", preload: false });
export const unbounded = Unbounded({ subsets: ["latin"], variable: "--f-unbounded", preload: false });
export const sora = Sora({ subsets: ["latin"], variable: "--f-sora", preload: false });
export const outfit = Outfit({ subsets: ["latin"], variable: "--f-outfit", preload: false });
export const playfair = Playfair_Display({ subsets: ["latin"], style: ["normal", "italic"], variable: "--f-playfair", preload: false });
export const fredoka = Fredoka({ subsets: ["latin"], variable: "--f-fredoka", preload: false });

export const siteFontVars = [instrument, interTight, jakarta, bricolage, fraunces, dmSans, cormorant, syne, archivo, manrope, spaceGrotesk, dmSerif, unbounded, sora, outfit, playfair, fredoka]
  .map((f) => f.variable)
  .join(" ");
