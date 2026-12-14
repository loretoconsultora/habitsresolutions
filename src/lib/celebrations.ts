"use client";

import { type AppState, todayKey } from "@/lib/store";
import { congratsText, reachedMilestone, skincareStreak } from "@/lib/skincare";
import { armsStreak, gymWeekStreak } from "@/lib/exercise";
import { readingCongrats, readingStreak } from "@/lib/reading";
import { HOBBIES, hobbyStreak, isEnabled, streakCongrats } from "@/lib/hobbies";

export type Celebration = { key: string; href: string; text: string; milestone: number };

export function armsCongrats(n: number) {
  return `¡Felicidades, llevas ${n} días seguidos haciendo tus ejercicios de brazo!`;
}

export function gymCongrats(n: number) {
  return `¡Felicidades, llevas ${n} semanas seguidas cumpliendo tu meta de gym!`;
}

/** Rachas activas que alcanzaron un hito (3, 5, 7 o 30). */
export function celebrations(state: AppState, today = todayKey()): Celebration[] {
  const out: Celebration[] = [];
  const push = (key: string, href: string, streak: number, text: string) => {
    const m = reachedMilestone(streak);
    if (m) out.push({ key, href, text, milestone: m });
  };
  const skin = skincareStreak(state, today);
  push("skincare", "/skincare", skin, congratsText(skin));
  const arms = armsStreak(state, today);
  push("brazos", "/ejercicio", arms, armsCongrats(arms));
  const gym = gymWeekStreak(state, today);
  push("gym", "/ejercicio", gym, gymCongrats(gym));
  const read = readingStreak(state, today);
  push("lectura", "/lectura", read, readingCongrats(read));
  for (const h of HOBBIES) {
    if (!isEnabled(h, today)) continue;
    const n = hobbyStreak(state, h, today);
    push(h.id, `/${h.id}`, n, streakCongrats(h, n));
  }
  return out;
}

export function milestoneIcon(m: number) {
  return m >= 30 ? "🏆" : m >= 7 ? "🌟" : m >= 5 ? "✨" : "🎉";
}
