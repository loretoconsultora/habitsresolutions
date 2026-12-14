"use client";

import { reachedMilestone } from "@/lib/skincare";
import { milestoneIcon } from "@/lib/celebrations";

/** Felicitación al alcanzar una racha de 3, 5, 7 o 30. No muestra nada por debajo de 3. */
export default function MilestoneBanner({ streak, text, unit }: { streak: number; text: string; unit: string }) {
  const m = reachedMilestone(streak);
  if (!m) return null;
  return (
    <div className="rounded-3xl bg-gradient-to-br from-pink-400 to-rose-500 p-5 text-white shadow-lg shadow-rose-500/20">
      <p className="text-3xl">{milestoneIcon(m)}</p>
      <p className="mt-2 text-lg font-semibold">{text}</p>
      <p className="text-sm opacity-90">
        Lograste el hito de {m} {unit}. ¡Sigue así!
      </p>
    </div>
  );
}
