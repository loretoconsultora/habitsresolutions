"use client";

import {
  type AppState,
  type ExerciseState,
  addDays,
  newId,
  setState,
  todayKey,
  weekStart,
} from "@/lib/store";

/** Repeticiones por ejercicio de brazo. */
export const ARM_REPS = 30;

/** Meta semanal de días de gym (semana de lunes a domingo). */
export const GYM_WEEKLY_GOAL = 4;

/** Semana (lunes) en la que empieza el registro de gym en la app. */
export const GYM_START_WEEK = "2026-12-14";

/** Semanas cumplidas antes de empezar a usar la app. */
export const GYM_PRIOR_WEEKS = 2;

/** Calificación mínima para que una actividad extra se recomiende la semana siguiente. */
export const RECOMMEND_MIN_RATING = 4;

function updateExercise(fn: (e: ExerciseState) => ExerciseState) {
  setState((s) => ({ ...s, exercise: fn(s.exercise) }));
}

// ---------- Brazos (diario) ----------

export function armsDone(state: AppState, day: string): number[] {
  return state.exercise.arms[day] ?? [];
}

export function armsComplete(state: AppState, day: string): boolean {
  const done = armsDone(state, day);
  return [0, 1, 2].every((i) => done.includes(i));
}

export function toggleArm(day: string, index: number) {
  updateExercise((e) => {
    const prev = e.arms[day] ?? [];
    const next = prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index];
    return { ...e, arms: { ...e.arms, [day]: next } };
  });
}

export function setArmNames(names: string[]) {
  updateExercise((e) => ({ ...e, armNames: names }));
}

/** Días seguidos con los 3 ejercicios de brazo (si hoy aún no, cuenta hasta ayer). */
export function armsStreak(state: AppState, today = todayKey()): number {
  let day = armsComplete(state, today) ? today : addDays(today, -1);
  let n = 0;
  while (armsComplete(state, day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

// ---------- Gym (semanal) ----------

export function toggleGym(day: string) {
  updateExercise((e) => ({
    ...e,
    gym: e.gym.includes(day) ? e.gym.filter((d) => d !== day) : [...e.gym, day],
  }));
}

export function gymCount(state: AppState, monday: string): number {
  const end = addDays(monday, 6);
  return state.exercise.gym.filter((d) => d >= monday && d <= end).length;
}

/**
 * Semanas seguidas cumpliendo la meta. La semana en curso suma solo si ya se cumplió;
 * si aún no, no rompe la racha. Incluye las semanas previas a la app si la cadena llega hasta el inicio.
 */
export function gymWeekStreak(state: AppState, today = todayKey()): number {
  const current = weekStart(today);
  let week = gymCount(state, current) >= GYM_WEEKLY_GOAL ? current : addDays(current, -7);
  let n = 0;
  while (week >= GYM_START_WEEK) {
    if (gymCount(state, week) < GYM_WEEKLY_GOAL) return n;
    n++;
    week = addDays(week, -7);
  }
  return n + GYM_PRIOR_WEEKS;
}

// ---------- Actividades extra ----------

export function addExtra(date: string, discipline: string, rating: number) {
  updateExercise((e) => ({ ...e, extras: [...e.extras, { id: newId(), date, discipline, rating }] }));
}

export function deleteExtra(id: string) {
  updateExercise((e) => ({ ...e, extras: e.extras.filter((x) => x.id !== id) }));
}

export function extrasInWeek(state: AppState, monday: string) {
  const end = addDays(monday, 6);
  return state.exercise.extras
    .filter((x) => x.date >= monday && x.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date));
}

const norm = (s: string) => s.trim().toLocaleLowerCase("es");

/** Disciplinas de la semana pasada calificadas con 4–5 estrellas que aún no se hacen esta semana. */
export function recommendations(state: AppState, today = todayKey()): { discipline: string; rating: number }[] {
  const current = weekStart(today);
  const thisWeek = new Set(extrasInWeek(state, current).map((x) => norm(x.discipline)));
  const best = new Map<string, { discipline: string; rating: number }>();
  for (const x of extrasInWeek(state, addDays(current, -7))) {
    if (x.rating < RECOMMEND_MIN_RATING || thisWeek.has(norm(x.discipline))) continue;
    const prev = best.get(norm(x.discipline));
    if (!prev || x.rating > prev.rating) best.set(norm(x.discipline), { discipline: x.discipline, rating: x.rating });
  }
  return [...best.values()];
}

/** Disciplinas usadas antes, para autocompletar. */
export function knownDisciplines(state: AppState): string[] {
  const seen = new Map<string, string>();
  for (const x of state.exercise.extras) seen.set(norm(x.discipline), x.discipline);
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "es"));
}
