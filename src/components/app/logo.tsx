import { useId } from "react";

// The Visibloom logo: the orange ribbon "V" mark plus the wordmark with its spark.
// Vector redraw of the brand logo, so it stays sharp at every size.

export function LogoMark({ className = "size-8" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 56" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2=".35" y2="1">
          <stop offset="0" stopColor="#FF9A33" />
          <stop offset=".55" stopColor="#F86A12" />
          <stop offset="1" stopColor="#D9480A" />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="1" y1="0" x2=".2" y2="1">
          <stop offset="0" stopColor="#FFA43F" />
          <stop offset=".6" stopColor="#F5761C" />
          <stop offset="1" stopColor="#FF9C3A" />
        </linearGradient>
      </defs>
      <path d="M13 9 31 44" fill="none" stroke={`url(#${id}l)`} strokeWidth="16" strokeLinecap="round" />
      <path d="M51 9 36.5 40.5C33.8 46.4 26.5 47.6 22.5 43" fill="none" stroke={`url(#${id}r)`} strokeWidth="16" strokeLinecap="round" />
    </svg>
  );
}

export function Spark({ className = "size-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 0c.8 6 5.2 10.4 12 12-6.8 1.6-11.2 6-12 12-.8-6-5.2-10.4-12-12C6.8 10.4 11.2 6 12 0Z" fill="#F7892C" />
    </svg>
  );
}

/** Mark + wordmark. `tone="light"` for dark backgrounds. */
export function Logo({ className = "", size = "md", tone = "dark" }: { className?: string; size?: "sm" | "md" | "lg"; tone?: "dark" | "light" }) {
  const s = { sm: ["h-6 w-7", "text-[19px]", "size-2.5"], md: ["h-7 w-8", "text-[22px]", "size-3"], lg: ["h-10 w-11", "text-[32px]", "size-4"] }[size];
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className={`${s[0]} shrink-0`} />
      <span className={`relative font-display leading-none font-bold tracking-[-.02em] ${s[1]} ${tone === "light" ? "text-white" : "text-[#141210]"}`}>
        Visibloom
        <Spark className={`absolute -top-[.45em] -right-[.5em] ${s[2]}`} />
      </span>
      <span className="sr-only">Visibloom home</span>
    </span>
  );
}
