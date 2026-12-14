import type { Metadata } from "next";
import ExerciseApp from "@/components/ExerciseApp";
import SectionHeader from "@/components/SectionHeader";

export const metadata: Metadata = { title: "Ejercicio" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-8">
      <SectionHeader title="🏃 Ejercicio" subtitle="Brazos todos los días, gym 4 veces por semana y clases extra." />
      <ExerciseApp />
    </main>
  );
}
