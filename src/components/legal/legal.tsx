import Link from "next/link";

/** Where people reach us: the reply-to or sender address set for email. */
export function contactEmail() {
  const raw = process.env.EMAIL_REPLY_TO || process.env.EMAIL_FROM || "";
  return raw.match(/[^\s<>@]+@[^\s<>@]+\.[a-z]{2,}/i)?.[0] ?? null;
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-[760px] px-6 py-14 sm:py-20">
      <Link href="/" className="text-sm font-semibold text-muted hover:text-ink">← Visibloom</Link>
      <h1 className="mt-6 font-display text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 text-sm text-muted">Last updated {updated}</p>
      <div className="mt-10 space-y-4 text-[16.5px] leading-relaxed text-ink/85 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_a]:underline [&_a]:underline-offset-2 [&_ul]:space-y-2">
        {children}
      </div>
      <p className="mt-14 flex gap-5 border-t border-line pt-6 text-sm text-muted">
        <Link href="/privacy" className="hover:text-ink">Privacy</Link>
        <Link href="/terms" className="hover:text-ink">Terms</Link>
        <span>© Visibloom</span>
      </p>
    </main>
  );
}

export function Contact() {
  const email = contactEmail();
  return email ? <a href={`mailto:${email}`}>{email}</a> : <>the contact address on our website</>;
}
