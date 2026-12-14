import type { Metadata } from "next";
import HabitsApp from "@/components/HabitsApp";
import SectionHeader from "@/components/SectionHeader";

export const metadata: Metadata = { title: "Hábitos y Propósitos" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-16 pt-8">
      <SectionHeader title="🎯 Hábitos y Propósitos" subtitle="Pequeños pasos diarios para cumplir tus metas del año." />
      <HabitsApp />
    </main>
  );
}
