import Link from "next/link";
import { Logo } from "@/components/app/logo";

export function BrandHeader({ right }: { right?: React.ReactNode }) {
  return (
    <header className="border-b border-line bg-cream2/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-5">
        <Link href="/" aria-label="Visibloom home">
          <Logo size="sm" />
        </Link>
        {right}
      </div>
    </header>
  );
}
