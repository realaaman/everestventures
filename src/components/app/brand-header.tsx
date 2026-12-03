import Link from "next/link";

export function BrandHeader({ right }: { right?: React.ReactNode }) {
  return (
    <header className="border-b border-line bg-cream2/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-5">
        <Link href="/" className="font-display text-lg font-bold tracking-tight">
          Visibloom<span className="text-accent">.</span>
        </Link>
        {right}
      </div>
    </header>
  );
}
