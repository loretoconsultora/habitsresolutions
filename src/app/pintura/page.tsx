import type { Metadata } from "next";
import HobbyApp from "@/components/HobbyApp";
import SectionHeader from "@/components/SectionHeader";

export const metadata: Metadata = { title: "Pintura" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-8">
      <SectionHeader title="🎨 Pintura" subtitle="Pintar algo al menos cada 2 semanas." />
      <HobbyApp id="pintura" />
    </main>
  );
}
