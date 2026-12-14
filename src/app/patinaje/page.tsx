import type { Metadata } from "next";
import HobbyApp from "@/components/HobbyApp";
import SectionHeader from "@/components/SectionHeader";

export const metadata: Metadata = { title: "Patinaje sobre hielo" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-8">
      <SectionHeader title="⛸️ Patinaje sobre hielo" subtitle="Una asistencia por semana, desde el 1 de febrero de 2027." />
      <HobbyApp id="patinaje" />
    </main>
  );
}
