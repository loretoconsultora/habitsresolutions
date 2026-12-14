"use client";

import Link from "next/link";
import { useState } from "react";
import { parseKey, setName, todayKey, useAppState, weekStart } from "@/lib/store";
import { GYM_WEEKLY_GOAL, armsDone, gymCount, recommendations } from "@/lib/exercise";
import { congratsText, isMomentDone, reachedMilestone, routineFor, skincareStreak } from "@/lib/skincare";

const longDate = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" });

function greeting(hour: number) {
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

export default function Home() {
  const state = useAppState();
  const [editing, setEditing] = useState(false);

  if (!state) return <div className="py-24 text-center text-stone-400">Cargando…</div>;

  if (!state.profile.name || editing) {
    return <NameForm initial={state.profile.name} onDone={() => setEditing(false)} />;
  }

  const today = todayKey();
  const streak = skincareStreak(state, today);
  const milestone = reachedMilestone(streak);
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
          <button onClick={() => setEditing(true)} className="text-sm underline underline-offset-2 hover:text-stone-800">
            Cambiar nombre
          </button>
        </p>
      </header>

      {milestone && (
        <Link
          href="/skincare"
          className="rounded-3xl bg-gradient-to-br from-pink-400 to-rose-500 p-5 text-white shadow-lg shadow-rose-500/20"
        >
          <p className="text-lg font-semibold">🎉 {congratsText(streak)}</p>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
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

        <div className="flex min-h-36 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-stone-200 p-5 text-center text-sm text-stone-400 dark:border-stone-800">
          <span className="text-2xl">＋</span>
          Próximas secciones
        </div>
      </div>
    </div>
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
