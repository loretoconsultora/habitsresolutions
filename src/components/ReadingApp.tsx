"use client";

import { useState } from "react";
import MilestoneBanner from "@/components/MilestoneBanner";
import { addDays, parseKey, todayKey, useAppState, weekStart } from "@/lib/store";
import {
  MIN_PAGES,
  READING_START,
  bookById,
  currentBook,
  daysForBook,
  finishBook,
  readOn,
  readingCongrats,
  readingStreak,
  reopenBook,
  startBook,
  toggleReading,
} from "@/lib/reading";

const dayName = new Intl.DateTimeFormat("es", { weekday: "short" });
const longDate = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" });
const shortDate = new Intl.DateTimeFormat("es", { day: "numeric", month: "short" });

const card = "rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900";
const input =
  "rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400 dark:border-stone-700 dark:bg-stone-900";
const short = (d: string) => dayName.format(parseKey(d)).replace(".", "");

export default function ReadingApp() {
  const state = useAppState();
  // null = semana/día actual; la fecha solo se calcula en el navegador
  const [pickedWeek, setWeek] = useState<string | null>(null);
  const [pickedDay, setDay] = useState<string | null>(null);

  if (!state) return <div className="py-24 text-center text-stone-400">Cargando…</div>;

  const today = todayKey();
  const thisWeek = weekStart(today);
  const week = pickedWeek ?? thisWeek;
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const selected = pickedDay && days.includes(pickedDay) ? pickedDay : days.includes(today) ? today : days[6];

  const book = currentBook(state);
  const streak = readingStreak(state, today);
  const totalDays = Object.keys(state.reading.log).length;
  const finished = state.reading.books.filter((b) => b.finishedAt !== null).reverse();

  const loggedBookId = state.reading.log[selected];
  const loggedBook = loggedBookId ? bookById(state, loggedBookId) : undefined;
  const checked = readOn(state, selected);
  const editable = selected >= READING_START && selected <= today && (checked || book !== null);

  const goWeek = (w: string) => {
    setWeek(w);
    setDay(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <MilestoneBanner streak={streak} text={readingCongrats(streak)} unit="días leyendo" />

      <div className="grid grid-cols-3 gap-3">
        <Stat value={String(streak)} label="Racha (días)" />
        <Stat value={String(totalDays)} label="Días leídos" />
        <Stat value={String(finished.length)} label="Libros terminados" />
      </div>

      {/* Libro en curso */}
      <section className={card}>
        <h2 className="text-lg font-semibold">📖 Libro en curso</h2>
        {book ? (
          <div className="mt-3 flex flex-col gap-3">
            <div className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/40">
              <p className="text-lg font-semibold">{book.title}</p>
              {book.author && <p className="text-sm text-stone-600 dark:text-stone-400">{book.author}</p>}
              <p className="mt-2 text-xs text-stone-500">
                Desde el {shortDate.format(parseKey(book.startedAt))} · {daysForBook(state, book.id)}{" "}
                {daysForBook(state, book.id) === 1 ? "día" : "días"} de lectura
              </p>
            </div>
            <button
              onClick={() => {
                if (confirm(`¿Terminaste "${book.title}"? Se cerrará y podrás empezar otro libro.`)) finishBook(book.id, today);
              }}
              className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
            >
              ✅ Terminar libro
            </button>
          </div>
        ) : (
          <NewBookForm today={today} />
        )}
      </section>

      {/* Registro diario */}
      <section className={card}>
        <div className="flex items-center justify-between">
          <button
            onClick={() => goWeek(addDays(week, -7))}
            disabled={week <= weekStart(READING_START)}
            className="rounded-lg px-3 py-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30 dark:hover:bg-stone-800"
            aria-label="Semana anterior"
          >
            ←
          </button>
          <p className="text-sm font-medium">
            {week === thisWeek ? "Esta semana · " : ""}
            {shortDate.format(parseKey(days[0]))} – {shortDate.format(parseKey(days[6]))}
          </p>
          <button
            onClick={() => goWeek(addDays(week, 7))}
            disabled={week >= thisWeek}
            className="rounded-lg px-3 py-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30 dark:hover:bg-stone-800"
            aria-label="Semana siguiente"
          >
            →
          </button>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1">
          {days.map((d) => (
            <button
              key={d}
              onClick={() => setDay(d)}
              aria-pressed={selected === d}
              className={`flex flex-col items-center gap-1 rounded-xl py-2 text-xs ${
                selected === d ? "bg-emerald-100 ring-2 ring-emerald-400 dark:bg-emerald-950/60" : "hover:bg-stone-100 dark:hover:bg-stone-800"
              } ${d > today || d < READING_START ? "opacity-40" : ""}`}
            >
              <span className="uppercase text-stone-500">{short(d)}</span>
              <span className={`font-semibold ${d === today ? "text-emerald-600 dark:text-emerald-400" : ""}`}>
                {parseKey(d).getDate()}
              </span>
              <span>{readOn(state, d) ? "📖" : "·"}</span>
            </button>
          ))}
        </div>

        <p className="mt-4 text-sm font-medium first-letter:uppercase">
          {selected === today ? "Hoy · " : ""}
          {longDate.format(parseKey(selected))}
        </p>
        <label
          className={`mt-2 flex items-center gap-3 rounded-xl border p-4 ${
            checked
              ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40"
              : "border-stone-200 dark:border-stone-800"
          } ${editable ? "cursor-pointer" : "opacity-50"}`}
        >
          <input
            type="checkbox"
            checked={checked}
            disabled={!editable}
            onChange={() => toggleReading(selected, book?.id ?? null)}
            className="size-5 accent-emerald-500"
          />
          <span className="flex-1">
            <span className="font-medium">Lectura de mínimo {MIN_PAGES} páginas</span>
            <span className="block text-xs text-stone-500">
              {checked
                ? `Leíste ${loggedBook ? `“${loggedBook.title}”` : "un libro"}`
                : book
                  ? `Se registrará en “${book.title}”`
                  : "Agrega un libro para empezar a registrar"}
            </span>
          </span>
        </label>
        {selected > today && <p className="mt-2 text-xs text-stone-400">Podrás registrarlo ese día.</p>}
      </section>

      {/* Libros terminados */}
      {finished.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">📚 Libros terminados</h2>
          <ul className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
            {finished.map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="flex-1">
                  <span className="font-medium">{b.title}</span>
                  {b.author && <span className="text-stone-500"> · {b.author}</span>}
                  <span className="block text-xs text-stone-500">
                    {shortDate.format(parseKey(b.startedAt))} – {shortDate.format(parseKey(b.finishedAt!))} ·{" "}
                    {daysForBook(state, b.id)} {daysForBook(state, b.id) === 1 ? "día" : "días"} de lectura
                  </span>
                </span>
                {!book && (
                  <button
                    onClick={() => reopenBook(b.id)}
                    className="text-xs text-stone-500 underline underline-offset-2"
                    title="Por si lo cerraste por error"
                  >
                    Reabrir
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function NewBookForm({ today }: { today: string }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        startBook(title.trim(), author.trim(), today);
      }}
      className="mt-3 flex flex-col gap-2"
    >
      <p className="text-sm text-stone-500">No tienes un libro abierto. Agrega el que vas a leer:</p>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título del libro" maxLength={120} className={input} />
      <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Autor (opcional)" maxLength={80} className={input} />
      <button
        type="submit"
        disabled={!title.trim()}
        className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900"
      >
        Empezar libro
      </button>
    </form>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-[11px] leading-tight text-stone-500">{label}</p>
    </div>
  );
}
