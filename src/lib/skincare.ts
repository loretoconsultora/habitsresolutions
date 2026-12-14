"use client";

import { type AppState, type SkincareDay, addDays, parseKey, setState, todayKey } from "@/lib/store";

export type Moment = "am" | "pm";
export type Step = { name: string; optional?: boolean };
export type DayRoutine = { focus: string; am: Step[]; pm: Step[]; note?: string };

/** Primer día del registro de skin care. Antes de esta fecha no se cuenta nada. */
export const SKINCARE_START = "2026-12-12";

/** Hitos de racha que reciben reconocimiento. */
export const MILESTONES = [3, 5, 7, 30];

const step = (name: string): Step => ({ name });
const optional = (name: string): Step => ({ name, optional: true });

const MANANA: Step[] = [
  step("Limpiador"),
  step("Ácido hialurónico"),
  step("Crema de día"),
  step("Protector solar"),
];

const NOCHE_RECUPERACION: Step[] = [step("Limpiador"), step("Ácido hialurónico"), step("Crema de noche")];

/** Rutina por día de la semana (0 = domingo … 6 = sábado). */
export const WEEKLY_ROUTINE: Record<number, DayRoutine> = {
  1: {
    focus: "Hidratación",
    am: [
      step("Limpiador Effaclar"),
      step("Sérum ácido hialurónico"),
      optional("Crema de día L'Oréal (si la necesitas)"),
      step("Protector solar FPS 50+"),
    ],
    pm: [step("Limpiador Effaclar"), step("Sérum ácido hialurónico"), step("Crema de noche L'Oréal")],
  },
  2: { focus: "Hidratación", am: MANANA, pm: NOCHE_RECUPERACION },
  3: {
    focus: "Retinol",
    am: MANANA,
    pm: [step("Limpiador"), step("Retinol L'Oréal Revitalift"), step("Crema de noche")],
  },
  4: { focus: "Recuperación", am: MANANA, pm: NOCHE_RECUPERACION },
  5: { focus: "Recuperación", am: MANANA, pm: NOCHE_RECUPERACION },
  6: {
    focus: "Exfoliación opcional",
    am: MANANA,
    pm: [
      step("Limpiador"),
      optional("Effaclar Sérum Concentrado (si tu piel está completamente recuperada)"),
      step("Crema hidratante"),
    ],
    note: "Si tienes resequedad o sensibilidad, omite el exfoliante y solamente hidrata.",
  },
  0: { focus: "Recuperación", am: MANANA, pm: NOCHE_RECUPERACION },
};

const EYE_CREAM = step("Crema contorno de ojos");

/** Inserta la crema de contorno de ojos antes de la crema facial (o al final si no hay). */
function withEyeCream(steps: Step[]): Step[] {
  const i = steps.findIndex((x) => x.name.startsWith("Crema"));
  const at = i === -1 ? steps.length : i;
  return [...steps.slice(0, at), EYE_CREAM, ...steps.slice(at)];
}

export function routineFor(day: string): DayRoutine {
  const r = WEEKLY_ROUTINE[parseKey(day).getDay()];
  return { ...r, am: withEyeCream(r.am), pm: withEyeCream(r.pm) };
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
    const required = routineFor(day)[m].filter((x) => !x.optional);
    const done = required.every((x) => steps.includes(x.name));
    return writeDay(s, day, { ...entry, [m]: { steps, done } });
  });
}

/** Marca o desmarca toda la rutina (día o noche) de una fecha. */
export function toggleMoment(day: string, m: Moment) {
  setState((s) => {
    const entry = s.skincare.log[day] ?? {};
    const done = !entry[m]?.done;
    return writeDay(s, day, { ...entry, [m]: { steps: done ? routineFor(day)[m].map((x) => x.name) : [], done } });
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
