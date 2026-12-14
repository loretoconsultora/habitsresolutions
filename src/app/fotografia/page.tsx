import type { Metadata } from "next";
import HobbyApp from "@/components/HobbyApp";
import SectionHeader from "@/components/SectionHeader";

export const metadata: Metadata = { title: "Fotografía" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-8">
      <SectionHeader title="📷 Fotografía" subtitle="Un taller de práctica por semana." />
      <HobbyApp id="fotografia" />
    </main>
  );
}
