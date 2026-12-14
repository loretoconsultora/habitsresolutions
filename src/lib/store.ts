"use client";

import { useSyncExternalStore } from "react";

export type Habit = {
  id: string;
  name: string;
  emoji: string;
  resolutionId: string | null;
  createdAt: string; // YYYY-MM-DD
  done: string[]; // fechas YYYY-MM-DD en que se cumplió
};

export type Resolution = {
  id: string;
  title: string;
  category: string;
  why: string;
  createdAt: string;
  achieved: boolean;
};

export type RoutineEntry = { steps: string[]; done: boolean };
export type SkincareDay = { am?: RoutineEntry; pm?: RoutineEntry };

export type ExtraActivity = { id: string; date: string; discipline: string; rating: number };

export type ExerciseState = {
  armNames: string[];
  arms: Record<string, number[]>; // fecha -> índices de ejercicios de brazo hechos
  gym: string[]; // fechas con gym
  extras: ExtraActivity[];
};

export const DEFAULT_ARM_NAMES = ["Ejercicio de brazo 1", "Ejercicio de brazo 2", "Ejercicio de brazo 3"];

export type HobbyEntry = { id: string; date: string; note: string; details?: Record<string, string> };

export type Book = { id: string; title: string; author: string; startedAt: string; finishedAt: string | null };

export type ReadingState = {
  books: Book[];
  log: Record<string, string>; // fecha -> id del libro leído ese día
};

export type AppState = {
  version: 1;
  profile: { name: string };
  habits: Habit[];
  resolutions: Resolution[];
  skincare: { log: Record<string, SkincareDay> };
  exercise: ExerciseState;
  hobbies: Record<string, HobbyEntry[]>;
  reading: ReadingState;
};

const KEY = "habitsresolutions:v1";
const EMPTY: AppState = {
  version: 1,
  profile: { name: "" },
  habits: [],
  resolutions: [],
  skincare: { log: {} },
  exercise: { armNames: DEFAULT_ARM_NAMES, arms: {}, gym: [], extras: [] },
  hobbies: {},
  reading: { books: [], log: {} },
};

export const CATEGORIES = [
  "Salud",
  "Mente",
  "Finanzas",
  "Trabajo",
  "Relaciones",
  "Aprendizaje",
  "Hogar",
  "Otro",
];

// ---------- Fechas (siempre en hora local) ----------

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

/** Lunes de la semana que contiene `day`. */
export function weekStart(day: string): string {
  const offset = (parseKey(day).getDay() + 6) % 7;
  return addDays(day, -offset);
}

/** Días entre dos fechas (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86_400_000);
}

export function todayKey(): string {
  return dateKey(new Date());
}

export function lastNDays(n: number, end = todayKey()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(end, -i));
  return out;
}

// ---------- Rachas ----------

export function currentStreak(habit: Habit, today = todayKey()): number {
  const set = new Set(habit.done);
  let day = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function bestStreak(habit: Habit): number {
  const days = [...new Set(habit.done)].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** Porcentaje de días cumplidos en los últimos `n` días (contando desde que existe el hábito). */
export function completionRate(habit: Habit, n: number, today = todayKey()): number {
  const days = lastNDays(n, today).filter((d) => d >= habit.createdAt);
  if (days.length === 0) return 0;
  const set = new Set(habit.done);
  return days.filter((d) => set.has(d)).length / days.length;
}

// ---------- Almacenamiento en localStorage ----------

let cache: { raw: string | null; state: AppState } = { raw: null, state: EMPTY };
const listeners = new Set<() => void>();

function sanitize(value: unknown): AppState {
  if (!value || typeof value !== "object") return EMPTY;
  const v = value as Partial<AppState>;
  const log = v.skincare?.log;
  const ex = v.exercise;
  const isRecord = (x: unknown): x is Record<string, never> => !!x && typeof x === "object" && !Array.isArray(x);
  return {
    version: 1,
    profile: { name: typeof v.profile?.name === "string" ? v.profile.name : "" },
    habits: Array.isArray(v.habits) ? v.habits : [],
    resolutions: Array.isArray(v.resolutions) ? v.resolutions : [],
    skincare: { log: isRecord(log) ? log : {} },
    exercise: {
      armNames:
        Array.isArray(ex?.armNames) && ex.armNames.length === 3 ? ex.armNames.map(String) : DEFAULT_ARM_NAMES,
      arms: isRecord(ex?.arms) ? ex.arms : {},
      gym: Array.isArray(ex?.gym) ? ex.gym : [],
      extras: Array.isArray(ex?.extras) ? ex.extras : [],
    },
    hobbies: isRecord(v.hobbies) ? v.hobbies : {},
    reading: {
      books: Array.isArray(v.reading?.books) ? v.reading.books : [],
      log: isRecord(v.reading?.log) ? v.reading.log : {},
    },
  };
}

function getSnapshot(): AppState {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let state = EMPTY;
    try {
      state = raw ? sanitize(JSON.parse(raw)) : EMPTY;
    } catch {
      state = EMPTY;
    }
    cache = { raw, state };
  }
  return cache.state;
}

function getServerSnapshot(): AppState | null {
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Se llama después de cada cambio hecho por la persona (lo usa la sincronización con la nube). */
let onLocalChange: ((s: AppState) => void) | null = null;
export function setChangeHandler(fn: ((s: AppState) => void) | null) {
  onLocalChange = fn;
}

function write(next: AppState) {
  window.localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function setState(updater: (s: AppState) => AppState) {
  const next = updater(getSnapshot());
  write(next);
  onLocalChange?.(next);
}

export function replaceState(value: unknown) {
  setState(() => sanitize(value));
}

/** Reemplaza los datos locales con los de la nube, sin volver a subirlos. */
export function loadFromCloud(value: unknown) {
  write(sanitize(value));
}

/** Datos locales actuales (para subirlos al crear un perfil). */
export function currentState(): AppState {
  return getSnapshot();
}

/** Borra los datos de este navegador (al cerrar sesión). */
export function clearLocal() {
  window.localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

/** ¿Hay registros guardados en este navegador? */
export function hasLocalData(s: AppState): boolean {
  return (
    s.habits.length > 0 ||
    s.resolutions.length > 0 ||
    Object.keys(s.skincare.log).length > 0 ||
    s.exercise.gym.length > 0 ||
    s.exercise.extras.length > 0 ||
    Object.keys(s.exercise.arms).length > 0 ||
    Object.values(s.hobbies).some((l) => l.length > 0) ||
    s.reading.books.length > 0
  );
}

/** Devuelve null durante el render en servidor e hidratación; luego el estado guardado. */
export function useAppState(): AppState | null {
  return useSyncExternalStore<AppState | null>(subscribe, getSnapshot, getServerSnapshot);
}

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ---------- Acciones ----------

export function addHabit(name: string, emoji: string, resolutionId: string | null) {
  setState((s) => ({
    ...s,
    habits: [
      ...s.habits,
      { id: newId(), name, emoji: emoji || "✅", resolutionId, createdAt: todayKey(), done: [] },
    ],
  }));
}

export function toggleHabitDay(id: string, day: string) {
  setState((s) => ({
    ...s,
    habits: s.habits.map((h) =>
      h.id !== id
        ? h
        : {
            ...h,
            // si se marca un día anterior a su creación, se adelanta la fecha de creación
            createdAt: day < h.createdAt ? day : h.createdAt,
            done: h.done.includes(day) ? h.done.filter((d) => d !== day) : [...h.done, day],
          },
    ),
  }));
}

export function deleteHabit(id: string) {
  setState((s) => ({ ...s, habits: s.habits.filter((h) => h.id !== id) }));
}

export function addResolution(title: string, category: string, why: string) {
  setState((s) => ({
    ...s,
    resolutions: [
      ...s.resolutions,
      { id: newId(), title, category, why, createdAt: todayKey(), achieved: false },
    ],
  }));
}

export function toggleResolutionAchieved(id: string) {
  setState((s) => ({
    ...s,
    resolutions: s.resolutions.map((r) => (r.id === id ? { ...r, achieved: !r.achieved } : r)),
  }));
}

export function deleteResolution(id: string) {
  setState((s) => ({
    ...s,
    resolutions: s.resolutions.filter((r) => r.id !== id),
    habits: s.habits.map((h) => (h.resolutionId === id ? { ...h, resolutionId: null } : h)),
  }));
}

export function setName(name: string) {
  setState((s) => ({ ...s, profile: { ...s.profile, name } }));
}
