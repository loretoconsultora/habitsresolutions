"use client";

import Link from "next/link";
import { useState } from "react";
import { logout, useSync } from "@/lib/sync";
import { type AppState, parseKey, setName, todayKey, useAppState, weekStart } from "@/lib/store";
import { MIN_PAGES, currentBook, readOn, readingStreak } from "@/lib/reading";
import { GYM_WEEKLY_GOAL, armsDone, gymCount, recommendations } from "@/lib/exercise";
import { isMomentDone, routineFor, skincareStreak } from "@/lib/skincare";
import { celebrations, milestoneIcon } from "@/lib/celebrations";
import {
  HOBBIES,
  type HobbyConfig,
  entriesInPeriod,
  hobbyStreak,
  isEnabled,
  periodEnd,
  periodStart,
  plural,
} from "@/lib/hobbies";

const fullDate = new Intl.DateTimeFormat("es", { day: "numeric", month: "long" });

const longDate = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" });

function greeting(hour: number) {
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

export default function Home() {
  const state = useAppState();
  const { session } = useSync();
  const [editing, setEditing] = useState(false);

  if (!state) return <div className="py-24 text-center text-stone-400">Cargando…</div>;

  if (!state.profile.name || editing) {
    return <NameForm initial={state.profile.name} onDone={() => setEditing(false)} />;
  }

  const today = todayKey();
  const streak = skincareStreak(state, today);
  const congrats = celebrations(state, today);
  const entry = state.skincare.log[today];
  const habitsDone = state.habits.filter((h) => h.done.includes(today)).length;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm first-letter:uppercase text-stone-500">{longDate.format(parseKey(today))}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">
          {greeting(new Date().getHours())}, {state.profile.name} 👋
        </h1>
        <p className="mt-1 text-stone-500">
          Te damos la bienvenida a tu espacio de bienestar.{" "}
          {session.status === "in" ? (
            <button
              onClick={() => {
                if (confirm("¿Cambiar de perfil? Tus registros quedan guardados en la nube.")) logout();
              }}
              className="text-sm underline underline-offset-2 hover:text-stone-800"
            >
              Cambiar de perfil
            </button>
          ) : (
            <button onClick={() => setEditing(true)} className="text-sm underline underline-offset-2 hover:text-stone-800">
              Cambiar nombre
            </button>
          )}
        </p>
      </header>

      {congrats.length > 0 && (
        <div className="flex flex-col gap-2">
          {congrats.map((c) => (
            <Link
              key={c.key}
              href={c.href}
              className="rounded-3xl bg-gradient-to-br from-pink-400 to-rose-500 px-5 py-4 text-white shadow-lg shadow-rose-500/20"
            >
              <p className="font-semibold">
                {milestoneIcon(c.milestone)} {c.text}
              </p>
            </Link>
          ))}
        </div>
      )}

      <Category title="Bienestar">
        <SectionCard
          href="/skincare"
          icon="🧴"
          title="Skin Care"
          color="from-rose-100 to-pink-50 dark:from-rose-950/60 dark:to-stone-900"
        >
          <p className="mb-2 text-sm text-rose-700 dark:text-rose-300">Hoy: {routineFor(today).focus}</p>
          <div className="flex gap-3 text-sm">
            <span className={isMomentDone(entry, "am") ? "" : "opacity-40"}>☀️ {isMomentDone(entry, "am") ? "Hecha" : "Pendiente"}</span>
            <span className={isMomentDone(entry, "pm") ? "" : "opacity-40"}>🌙 {isMomentDone(entry, "pm") ? "Hecha" : "Pendiente"}</span>
          </div>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            🔥 Racha: {streak} {streak === 1 ? "día" : "días"}
          </p>
        </SectionCard>

        <SectionCard
          href="/ejercicio"
          icon="🏃"
          title="Ejercicio"
          color="from-sky-100 to-indigo-50 dark:from-sky-950/60 dark:to-stone-900"
        >
          <div className="flex flex-col gap-1 text-sm">
            <span>
              🏋️ Gym: {gymCount(state, weekStart(today))}/{GYM_WEEKLY_GOAL} esta semana
            </span>
            <span>💪 Brazos hoy: {armsDone(state, today).length}/3</span>
            {recommendations(state, today).length > 0 && (
              <span className="text-indigo-700 dark:text-indigo-300">
                ⭐ Recuerda: {recommendations(state, today).map((r) => r.discipline).join(", ")}
              </span>
            )}
          </div>
        </SectionCard>
      </Category>

      <Category title="Hobbies">
        {HOBBIES.filter((h) => h.category === "hobbies").map((h) => (
          <HobbyCard key={h.id} h={h} state={state} today={today} />
        ))}
      </Category>

      <Category title="Crecimiento Personal">
        <SectionCard
          href="/lectura"
          icon="📖"
          title="Lectura"
          color="from-emerald-100 to-lime-50 dark:from-emerald-950/60 dark:to-stone-900"
        >
          <div className="flex flex-col gap-1 text-sm">
            <span>
              {readOn(state, today) ? "✅" : "⏳"} Hoy: mínimo {MIN_PAGES} páginas
            </span>
            <span className="truncate text-stone-600 dark:text-stone-400">
              {currentBook(state) ? `📚 ${currentBook(state)!.title}` : "📚 Agrega tu próximo libro"}
            </span>
            <span className="text-stone-600 dark:text-stone-400">
              🔥 Racha: {readingStreak(state, today)} {readingStreak(state, today) === 1 ? "día" : "días"}
            </span>
          </div>
        </SectionCard>
        {HOBBIES.filter((h) => h.category === "crecimiento").map((h) => (
          <HobbyCard key={h.id} h={h} state={state} today={today} />
        ))}
      </Category>

      <Category title="Metas">
        <SectionCard
          href="/habitos"
          icon="🎯"
          title="Hábitos y Propósitos"
          color="from-amber-100 to-orange-50 dark:from-amber-950/60 dark:to-stone-900"
        >
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {state.habits.length === 0
              ? "Define tus propósitos y hábitos diarios."
              : `${habitsDone} de ${state.habits.length} hábitos hoy`}
          </p>
        </SectionCard>
      </Category>
    </div>
  );
}

function HobbyCard({ h, state, today }: { h: HobbyConfig; state: AppState; today: string }) {
  if (!isEnabled(h, today)) {
    return (
      <div
        className="flex min-h-36 flex-col rounded-3xl border-2 border-dashed border-stone-200 p-5 text-stone-400 dark:border-stone-800"
      >
        <div className="flex items-center justify-between">
          <span className="text-3xl grayscale">{h.icon}</span>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium dark:bg-stone-800">Próximamente</span>
        </div>
        <p className="mt-3 text-lg font-semibold text-stone-500">{h.name}</p>
        <p className="text-sm">🔒 Se habilita el {fullDate.format(parseKey(h.start))}</p>
      </div>
    );
  }
  const p = periodStart(h, today);
  const n = entriesInPeriod(state, h, p).length;
  const hs = hobbyStreak(state, h, today);
  return (
    <SectionCard href={`/${h.id}`} icon={h.icon} title={h.name} color={h.color}>
      <div className="flex flex-col gap-1 text-sm">
        {h.goal === null ? (
          <span>{plural(n, h.unit)} esta {h.periodUnit[0]} · meta por definir</span>
        ) : (
          <span>
            {n >= h.goal ? "✅" : "⏳"} {n}/{h.goal} {h.periodWeeks === 1 ? "esta semana" : `hasta el ${fullDate.format(parseKey(periodEnd(h, p)))}`}
          </span>
        )}
        {h.goal !== null && (
          <span className="text-stone-600 dark:text-stone-400">
            🔥 Racha: {plural(hs, h.periodUnit)}
          </span>
        )}
      </div>
    </SectionCard>
  );
}

function Category({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-500">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function SectionCard({
  href,
  icon,
  title,
  color,
  children,
}: {
  href: string;
  icon: string;
  title: string;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`group flex min-h-36 flex-col rounded-3xl bg-gradient-to-br p-5 shadow-sm ring-1 ring-stone-200 transition hover:-translate-y-0.5 hover:shadow-md dark:ring-stone-800 ${color}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-3xl">{icon}</span>
        <span className="text-stone-400 transition group-hover:translate-x-0.5">→</span>
      </div>
      <p className="mt-3 text-lg font-semibold">{title}</p>
      <div className="mt-1">{children}</div>
    </Link>
  );
}

function NameForm({ initial, onDone }: { initial: string; onDone: () => void }) {
  const [value, setValue] = useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const v = value.trim();
        if (!v) return;
        setName(v);
        onDone();
      }}
      className="mx-auto mt-16 flex w-full max-w-sm flex-col gap-4 text-center"
    >
      <p className="text-4xl">🌸</p>
      <h1 className="text-2xl font-bold">¡Hola! ¿Cómo te llamas?</h1>
      <p className="text-sm text-stone-500">Usaremos tu nombre para personalizar tu inicio.</p>
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Tu nombre"
        maxLength={40}
        className="rounded-xl border border-stone-200 bg-white px-4 py-3 text-center text-lg outline-none focus:border-rose-400 dark:border-stone-700 dark:bg-stone-900"
      />
      <button
        type="submit"
        disabled={!value.trim()}
        className="rounded-xl bg-stone-900 px-4 py-3 font-medium text-white disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900"
      >
        Continuar
      </button>
    </form>
  );
}
