"use client";

import { type AppState, type Book, type ReadingState, addDays, newId, setState, todayKey } from "@/lib/store";

/** Páginas mínimas por día. */
export const MIN_PAGES = 15;

/** Primer día en que se puede registrar lectura. */
export const READING_START = "2026-12-14";

function update(fn: (r: ReadingState) => ReadingState) {
  setState((s) => ({ ...s, reading: fn(s.reading) }));
}

/** Libro en curso (como máximo uno). */
export function currentBook(state: AppState): Book | null {
  return state.reading.books.find((b) => b.finishedAt === null) ?? null;
}

export function bookById(state: AppState, id: string): Book | undefined {
  return state.reading.books.find((b) => b.id === id);
}

export function readOn(state: AppState, day: string): boolean {
  return day in state.reading.log;
}

/** Días leídos de un libro. */
export function daysForBook(state: AppState, id: string): number {
  return Object.values(state.reading.log).filter((b) => b === id).length;
}

export function startBook(title: string, author: string, today = todayKey()) {
  update((r) =>
    r.books.some((b) => b.finishedAt === null)
      ? r
      : { ...r, books: [...r.books, { id: newId(), title, author, startedAt: today, finishedAt: null }] },
  );
}

export function finishBook(id: string, today = todayKey()) {
  update((r) => ({ ...r, books: r.books.map((b) => (b.id === id ? { ...b, finishedAt: today } : b)) }));
}

export function reopenBook(id: string) {
  update((r) =>
    r.books.some((b) => b.finishedAt === null)
      ? r
      : { ...r, books: r.books.map((b) => (b.id === id ? { ...b, finishedAt: null } : b)) },
  );
}

/** Marca o desmarca la lectura del día; al marcar, se asocia al libro en curso. */
export function toggleReading(day: string, bookId: string | null) {
  update((r) => {
    if (day in r.log) {
      const log = { ...r.log };
      delete log[day];
      return { ...r, log };
    }
    if (!bookId) return r;
    return { ...r, log: { ...r.log, [day]: bookId } };
  });
}

/** Días seguidos leyendo (si hoy aún no, cuenta hasta ayer). */
export function readingStreak(state: AppState, today = todayKey()): number {
  let day = readOn(state, today) ? today : addDays(today, -1);
  let n = 0;
  while (readOn(state, day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function readingCongrats(n: number) {
  return `¡Felicidades, llevas ${n} días seguidos leyendo!`;
}
