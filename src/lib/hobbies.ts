"use client";

import { type AppState, type HobbyEntry, addDays, daysBetween, newId, setState, todayKey } from "@/lib/store";

export type HobbyId = "guitarra" | "pintura" | "fotografia" | "escultura" | "patinaje" | "podcast";

export type HobbyCategory = "hobbies" | "crecimiento";

export type HobbyConfig = {
  id: HobbyId;
  name: string;
  icon: string;
  category: HobbyCategory;
  /** Lunes en que empieza el registro; antes de esa fecha la sección está bloqueada. */
  start: string;
  /** Duración de cada periodo en semanas. */
  periodWeeks: number;
  /** Registros mínimos por periodo, o null si la meta está por definir. */
  goal: number | null;
  /** "dia": se marcan días (máximo uno por día). "obra": se registran piezas con título. */
  /** "slots": casillas que al marcarse piden los datos del registro. */
  mode: "dia" | "obra" | "slots";
  /** Para "obra": etiqueta del campo principal y si es obligatorio. */
  titleLabel?: string;
  titleRequired?: boolean;
  /** Para "obra": campos de texto adicionales. */
  extraFields?: { key: string; label: string; multiline?: boolean }[];
  goalText: string;
  unit: [string, string]; // registro: singular, plural
  periodUnit: [string, string]; // periodo: singular, plural
  /** Texto de felicitación: "llevas N {periodos} seguidas …". */
  streakText: string;
  color: string;
  accent: string;
};

export const HOBBIES: HobbyConfig[] = [
  {
    id: "guitarra",
    name: "Guitarra",
    icon: "🎸",
    category: "hobbies",
    start: "2026-12-14",
    periodWeeks: 1,
    goal: 4,
    mode: "dia",
    goalText: "Mínimo 4 días de práctica por semana",
    unit: ["día de práctica", "días de práctica"],
    periodUnit: ["semana", "semanas"],
    streakText: "practicando guitarra",
    color: "from-amber-100 to-yellow-50 dark:from-amber-950/60 dark:to-stone-900",
    accent: "amber",
  },
  {
    id: "pintura",
    name: "Pintura",
    icon: "🎨",
    category: "hobbies",
    start: "2026-12-14",
    periodWeeks: 2,
    goal: 1,
    mode: "obra",
    titleLabel: "¿Qué pintaste? (opcional)",
    goalText: "Pintar algo al menos cada 2 semanas",
    unit: ["pintura", "pinturas"],
    periodUnit: ["quincena", "quincenas"],
    streakText: "pintando",
    color: "from-fuchsia-100 to-purple-50 dark:from-fuchsia-950/60 dark:to-stone-900",
    accent: "fuchsia",
  },
  {
    id: "fotografia",
    name: "Fotografía",
    icon: "📷",
    category: "hobbies",
    start: "2026-12-14",
    periodWeeks: 1,
    goal: 1,
    mode: "obra",
    titleLabel: "Tema",
    titleRequired: true,
    extraFields: [
      { key: "insights", label: "Insights" },
      { key: "aprendizajes", label: "Aprendizajes" },
    ],
    goalText: "1 taller de práctica por semana",
    unit: ["taller", "talleres"],
    periodUnit: ["semana", "semanas"],
    streakText: "haciendo talleres de fotografía",
    color: "from-slate-200 to-zinc-50 dark:from-slate-800/60 dark:to-stone-900",
    accent: "slate",
  },
  {
    id: "escultura",
    name: "Escultura",
    icon: "🗿",
    category: "hobbies",
    start: "2027-01-04",
    periodWeeks: 1,
    goal: null,
    mode: "obra",
    titleLabel: "¿Qué esculpiste? (opcional)",
    goalText: "Meta por definir",
    unit: ["pieza", "piezas"],
    periodUnit: ["semana", "semanas"],
    streakText: "esculpiendo",
    color: "from-orange-100 to-stone-50 dark:from-orange-950/60 dark:to-stone-900",
    accent: "orange",
  },
  {
    id: "patinaje",
    name: "Patinaje sobre hielo",
    icon: "⛸️",
    category: "hobbies",
    start: "2027-02-01",
    periodWeeks: 1,
    goal: 1,
    mode: "dia",
    goalText: "1 asistencia por semana",
    unit: ["asistencia", "asistencias"],
    periodUnit: ["semana", "semanas"],
    streakText: "yendo a patinar",
    color: "from-cyan-100 to-sky-50 dark:from-cyan-950/60 dark:to-stone-900",
    accent: "cyan",
  },
];

HOBBIES.push({
  id: "podcast",
  name: "Escuchar Podcast",
  icon: "🎧",
  category: "crecimiento",
  start: "2026-12-14",
  periodWeeks: 1,
  goal: 2,
  mode: "slots",
  titleLabel: "Título del podcast",
  titleRequired: true,
  extraFields: [
    { key: "autor", label: "Autor", multiline: false },
    { key: "aprendizajes", label: "Aprendizajes destacados" },
  ],
  goalText: "Mínimo 2 capítulos por semana",
  unit: ["capítulo", "capítulos"],
  periodUnit: ["semana", "semanas"],
  streakText: "escuchando podcasts",
  color: "from-teal-100 to-emerald-50 dark:from-teal-950/60 dark:to-stone-900",
  accent: "teal",
});

export function getHobby(id: HobbyId): HobbyConfig {
  return HOBBIES.find((h) => h.id === id)!;
}

export function isEnabled(h: HobbyConfig, today = todayKey()): boolean {
  return today >= h.start;
}

export const plural = (n: number, [one, many]: [string, string]) => `${n} ${n === 1 ? one : many}`;

// ---------- Periodos ----------

/** Primer día del periodo (de `periodWeeks` semanas, alineado a `start`) que contiene `day`. */
export function periodStart(h: HobbyConfig, day: string): string {
  const len = 7 * h.periodWeeks;
  const n = Math.floor(daysBetween(h.start, day) / len);
  return addDays(h.start, n * len);
}

export function periodEnd(h: HobbyConfig, start: string): string {
  return addDays(start, 7 * h.periodWeeks - 1);
}

export function entries(state: AppState, h: HobbyConfig): HobbyEntry[] {
  return state.hobbies[h.id] ?? [];
}

export function entriesInPeriod(state: AppState, h: HobbyConfig, start: string): HobbyEntry[] {
  const end = periodEnd(h, start);
  return entries(state, h)
    .filter((e) => e.date >= start && e.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function periodMet(state: AppState, h: HobbyConfig, start: string): boolean {
  return h.goal !== null && entriesInPeriod(state, h, start).length >= h.goal;
}

/** Periodos seguidos cumpliendo la meta. El periodo en curso suma solo si ya se cumplió. */
export function hobbyStreak(state: AppState, h: HobbyConfig, today = todayKey()): number {
  if (h.goal === null || !isEnabled(h, today)) return 0;
  const len = 7 * h.periodWeeks;
  const current = periodStart(h, today);
  let p = periodMet(state, h, current) ? current : addDays(current, -len);
  let n = 0;
  while (p >= h.start && periodMet(state, h, p)) {
    n++;
    p = addDays(p, -len);
  }
  return n;
}

export function streakCongrats(h: HobbyConfig, streak: number): string {
  return `¡Felicidades, llevas ${plural(streak, h.periodUnit)} seguidas ${h.streakText}!`;
}

// ---------- Acciones ----------

function update(h: HobbyConfig, fn: (list: HobbyEntry[]) => HobbyEntry[]) {
  setState((s) => ({ ...s, hobbies: { ...s.hobbies, [h.id]: fn(s.hobbies[h.id] ?? []) } }));
}

/** Para hobbies por día: marca o desmarca la fecha. */
export function toggleDay(h: HobbyConfig, day: string) {
  update(h, (list) =>
    list.some((e) => e.date === day) ? list.filter((e) => e.date !== day) : [...list, { id: newId(), date: day, note: "" }],
  );
}

export function addEntry(h: HobbyConfig, day: string, note: string, details?: Record<string, string>) {
  update(h, (list) => [...list, { id: newId(), date: day, note, ...(details ? { details } : {}) }]);
}

export function deleteEntry(h: HobbyConfig, id: string) {
  update(h, (list) => list.filter((e) => e.id !== id));
}
