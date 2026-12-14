import type { Metadata } from "next";
import ReadingApp from "@/components/ReadingApp";
import SectionHeader from "@/components/SectionHeader";

export const metadata: Metadata = { title: "Lectura" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-8">
      <SectionHeader title="📖 Lectura" subtitle="Mínimo 15 páginas al día, un libro a la vez." />
      <ReadingApp />
    </main>
  );
}
