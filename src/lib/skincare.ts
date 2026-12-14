"use client";

import { type AppState, type SkincareDay, addDays, parseKey, setState, todayKey } from "@/lib/store";

export type Moment = "am" | "pm";
export type DayRoutine = { am: string[]; pm: string[] };

/** Primer día del registro de skin care. Antes de esta fecha no se cuenta nada. */
export const SKINCARE_START = "2026-12-12";

/** Hitos de racha que reciben reconocimiento. */
export const MILESTONES = [3, 5, 7, 30];

/**
 * Rutina por día de la semana (0 = domingo … 6 = sábado).
 * PROVISIONAL: se reemplaza con la rutina real.
 */
const BASE: DayRoutine = {
  am: ["Limpiador suave", "Tónico", "Sérum", "Hidratante", "Protector solar"],
  pm: ["Desmaquillante", "Limpiador", "Tratamiento", "Contorno de ojos", "Hidratante"],
};

export const WEEKLY_ROUTINE: Record<number, DayRoutine> = {
  0: BASE,
  1: BASE,
  2: BASE,
  3: BASE,
  4: BASE,
  5: BASE,
  6: BASE,
};

export function routineFor(day: string): DayRoutine {
  return WEEKLY_ROUTINE[parseKey(day).getDay()];
}

export function isMomentDone(entry: SkincareDay | undefined, m: Moment): boolean {
  return !!entry?.[m]?.done;
}

/** Un día cuenta para la racha cuando se completaron la rutina de día y la de noche. */
export function isDayComplete(entry: SkincareDay | undefined): boolean {
  return isMomentDone(entry, "am") && isMomentDone(entry, "pm");
}

export function canEdit(day: string, today = todayKey()): boolean {
  return day >= SKINCARE_START && day <= today;
}

export function toggleStep(day: string, m: Moment, step: string) {
  setState((s) => {
    const entry = s.skincare.log[day] ?? {};
    const prev = entry[m]?.steps ?? [];
    const steps = prev.includes(step) ? prev.filter((x) => x !== step) : [...prev, step];
    const all = routineFor(day)[m];
    const done = all.every((x) => steps.includes(x));
    return writeDay(s, day, { ...entry, [m]: { steps, done } });
  });
}

/** Marca o desmarca toda la rutina (día o noche) de una fecha. */
export function toggleMoment(day: string, m: Moment) {
  setState((s) => {
    const entry = s.skincare.log[day] ?? {};
    const done = !entry[m]?.done;
    return writeDay(s, day, { ...entry, [m]: { steps: done ? [...routineFor(day)[m]] : [], done } });
  });
}

function writeDay(s: AppState, day: string, entry: SkincareDay): AppState {
  return { ...s, skincare: { log: { ...s.skincare.log, [day]: entry } } };
}

/** Racha actual: días completos seguidos hasta hoy (si hoy aún no está completo, cuenta hasta ayer). */
export function skincareStreak(state: AppState, today = todayKey()): number {
  const log = state.skincare.log;
  let day = isDayComplete(log[today]) ? today : addDays(today, -1);
  let n = 0;
  while (day >= SKINCARE_START && isDayComplete(log[day])) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function skincareBestStreak(state: AppState, today = todayKey()): number {
  let best = 0;
  let run = 0;
  for (let d = SKINCARE_START; d <= today; d = addDays(d, 1)) {
    run = isDayComplete(state.skincare.log[d]) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Mayor hito alcanzado por la racha actual, o null. */
export function reachedMilestone(streak: number): number | null {
  const hit = MILESTONES.filter((m) => streak >= m);
  return hit.length ? hit[hit.length - 1] : null;
}

export function congratsText(streak: number): string {
  return `¡Felicidades, llevas ${streak} ${streak === 1 ? "día" : "días"} haciendo tu rutina de skin care!`;
}

/** Lunes de la semana que contiene `day`. */
export function weekStart(day: string): string {
  const offset = (parseKey(day).getDay() + 6) % 7;
  return addDays(day, -offset);
}
