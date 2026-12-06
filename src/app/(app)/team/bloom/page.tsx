import { notFound } from "next/navigation";
import { Suspense } from "react";
import { currentAdmin } from "@/lib/admin";
import { BloomConsole } from "./console";

// Team-only: the live chat console for visitors who asked for a person.
export const metadata = { title: "Bloom team console · Visibloom", robots: { index: false, follow: false } };

export default function BloomTeamPage() {
  return (
    <Suspense fallback={null}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  if (!(await currentAdmin())) notFound();
  return <BloomConsole />;
}
