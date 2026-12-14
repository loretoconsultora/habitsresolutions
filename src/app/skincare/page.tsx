import type { Metadata } from "next";
import SkincareApp from "@/components/SkincareApp";
import SectionHeader from "@/components/SectionHeader";

export const metadata: Metadata = { title: "Skin Care" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-8">
      <SectionHeader title="🧴 Skin Care" subtitle="Tu rutina de día y de noche, semana a semana." />
      <SkincareApp />
    </main>
  );
}
