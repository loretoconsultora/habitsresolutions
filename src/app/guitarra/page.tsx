import type { Metadata } from "next";
import HobbyApp from "@/components/HobbyApp";
import SectionHeader from "@/components/SectionHeader";

export const metadata: Metadata = { title: "Guitarra" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-8">
      <SectionHeader title="🎸 Guitarra" subtitle="Mínimo 4 días de práctica por semana." />
      <HobbyApp id="guitarra" />
    </main>
  );
}
