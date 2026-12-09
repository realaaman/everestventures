// Shown the moment a sidebar item is clicked, while the next view's data loads.
export default function Loading() {
  return (
    <div className="flex min-h-dvh" aria-busy="true" aria-live="polite">
      <div className="hidden w-[264px] shrink-0 border-r border-line bg-cream2 lg:block" />
      <div className="flex-1 space-y-5 p-8">
        <div className="h-10 w-72 animate-pulse rounded-xl bg-line" />
        <div className="h-56 animate-pulse rounded-[22px] bg-white/70" />
        <div className="grid gap-5 md:grid-cols-2">
          <div className="h-52 animate-pulse rounded-[22px] bg-white/70" />
          <div className="h-52 animate-pulse rounded-[22px] bg-white/70" />
        </div>
      </div>
    </div>
  );
}
