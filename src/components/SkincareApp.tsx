"use client";

import { useState } from "react";
import { addDays, parseKey, todayKey, useAppState } from "@/lib/store";
import {
  MILESTONES,
  type Moment,
  SKINCARE_START,
  canEdit,
  congratsText,
  isDayComplete,
  isMomentDone,
  reachedMilestone,
  routineFor,
  skincareBestStreak,
  skincareStreak,
  toggleMoment,
  toggleStep,
  weekStart,
} from "@/lib/skincare";

const dayName = new Intl.DateTimeFormat("es", { weekday: "short" });
const longDate = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" });
const shortDate = new Intl.DateTimeFormat("es", { day: "numeric", month: "short" });

const MOMENTS: { id: Moment; label: string; icon: string }[] = [
  { id: "am", label: "Rutina de día", icon: "☀️" },
  { id: "pm", label: "Rutina de noche", icon: "🌙" },
];

export default function SkincareApp() {
  const state = useAppState();
  // null = "hoy"; la fecha solo se calcula en el navegador, nunca al prerenderizar
  const [pickedDay, setSelected] = useState<string | null>(null);
  const [pickedWeek, setWeek] = useState<string | null>(null);

  if (!state) return <div className="py-24 text-center text-stone-400">Cargando…</div>;

  const today = todayKey();
  const selected = pickedDay ?? today;
  const week = pickedWeek ?? weekStart(today);

  const log = state.skincare.log;
  const streak = skincareStreak(state, today);
  const best = skincareBestStreak(state, today);
  const milestone = reachedMilestone(streak);
  const completeDays = Object.keys(log).filter((d) => d >= SKINCARE_START && d <= today && isDayComplete(log[d])).length;

  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const firstWeek = weekStart(SKINCARE_START);
  const thisWeek = weekStart(today);

  const history: string[] = [];
  for (let d = today; d >= SKINCARE_START; d = addDays(d, -1)) history.push(d);

  const editable = canEdit(selected, today);
  const routine = routineFor(selected);

  return (
    <div className="flex flex-col gap-6">
      {milestone && (
        <div className="rounded-3xl bg-gradient-to-br from-pink-400 to-rose-500 p-5 text-white shadow-lg shadow-rose-500/20">
          <p className="text-3xl">{milestone >= 30 ? "🏆" : milestone >= 7 ? "🌟" : milestone >= 5 ? "✨" : "🎉"}</p>
          <p className="mt-2 text-lg font-semibold">{congratsText(streak)}</p>
          <p className="text-sm opacity-90">Lograste el hito de {milestone} días. ¡Sigue así!</p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <Stat value={`${streak}`} label="Racha actual (días)" />
        <Stat value={`${best}`} label="Mejor racha (días)" />
        <Stat value={`${completeDays}`} label="Días completos" />
      </div>

      <div className="flex gap-2">
        {MILESTONES.map((m) => {
          const unlocked = best >= m;
          return (
            <div
              key={m}
              title={unlocked ? `Hito de ${m} días alcanzado` : `Faltan ${m - streak} días de racha`}
              className={`flex-1 rounded-2xl border p-2 text-center text-xs ${
                unlocked
                  ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
                  : "border-stone-200 text-stone-400 dark:border-stone-800"
              }`}
            >
              <div className="text-lg">{unlocked ? "🏅" : "🔒"}</div>
              {m} días
            </div>
          );
        })}
      </div>

      {/* Semana */}
      <section className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
        <div className="mb-3 flex items-center justify-between">
          <button
            onClick={() => setWeek(addDays(week, -7))}
            disabled={week <= firstWeek}
            className="rounded-lg px-2 py-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30 dark:hover:bg-stone-800"
            aria-label="Semana anterior"
          >
            ←
          </button>
          <p className="text-sm font-medium">
            {shortDate.format(parseKey(days[0]))} – {shortDate.format(parseKey(days[6]))}
          </p>
          <button
            onClick={() => setWeek(addDays(week, 7))}
            disabled={week >= thisWeek}
            className="rounded-lg px-2 py-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30 dark:hover:bg-stone-800"
            aria-label="Semana siguiente"
          >
            →
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((d) => {
            const e = log[d];
            const active = d >= SKINCARE_START && d <= today;
            return (
              <button
                key={d}
                onClick={() => setSelected(d)}
                aria-pressed={selected === d}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 text-xs transition ${
                  selected === d
                    ? "bg-rose-100 ring-2 ring-rose-400 dark:bg-rose-950/60"
                    : "hover:bg-stone-100 dark:hover:bg-stone-800"
                } ${active ? "" : "opacity-40"}`}
              >
                <span className="uppercase text-stone-500">{dayName.format(parseKey(d)).replace(".", "")}</span>
                <span className={`text-base font-semibold ${d === today ? "text-rose-600 dark:text-rose-400" : ""}`}>
                  {parseKey(d).getDate()}
                </span>
                <span className="flex gap-0.5">
                  <Dot on={isMomentDone(e, "am")} />
                  <Dot on={isMomentDone(e, "pm")} />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Día seleccionado */}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold first-letter:uppercase">
          {selected === today ? "Hoy · " : ""}
          {longDate.format(parseKey(selected))}
        </h2>
        <p className="-mt-2 text-sm">
          <span className="rounded-full bg-rose-100 px-3 py-1 font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            Enfoque: {routine.focus}
          </span>
        </p>
        {!editable && (
          <p className="rounded-xl bg-stone-100 p-3 text-sm text-stone-500 dark:bg-stone-900">
            {selected < SKINCARE_START
              ? `El registro comienza el ${longDate.format(parseKey(SKINCARE_START))}.`
              : "Este día todavía no llega; podrás registrarlo ese día."}
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {MOMENTS.map((m) => {
            const entry = log[selected]?.[m.id];
            const done = !!entry?.done;
            return (
              <div
                key={m.id}
                className={`rounded-2xl border p-4 ${
                  done
                    ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40"
                    : "border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-medium">
                    {m.icon} {m.label}
                  </p>
                  {done && <span className="text-xs font-medium text-emerald-600">Realizada ✓</span>}
                </div>
                <ul className="flex flex-col gap-2">
                  {routine[m.id].map(({ name: step, optional }) => {
                    const checked = !!entry?.steps.includes(step);
                    return (
                      <li key={step}>
                        <label className={`flex items-center gap-2 text-sm ${editable ? "cursor-pointer" : "opacity-50"}`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!editable}
                            onChange={() => toggleStep(selected, m.id, step)}
                            className="size-4 accent-rose-500"
                          />
                          <span className={checked ? "text-stone-400 line-through" : ""}>
                            {step}
                            {optional && <span className="ml-1 text-xs text-stone-400">(opcional)</span>}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                {m.id === "pm" && routine.note && (
                  <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                    💡 {routine.note}
                  </p>
                )}
                <button
                  onClick={() => toggleMoment(selected, m.id)}
                  disabled={!editable}
                  className="mt-4 w-full rounded-xl bg-stone-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-30 dark:bg-stone-100 dark:text-stone-900"
                >
                  {done ? "Desmarcar rutina" : "Marcar rutina completa"}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Historial */}
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Historial</h2>
        <ul className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
          {history.map((d) => {
            const e = log[d];
            return (
              <li key={d}>
                <button
                  onClick={() => {
                    setSelected(d);
                    setWeek(weekStart(d));
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-stone-50 dark:hover:bg-stone-800/50"
                >
                  <span className="flex-1 first-letter:uppercase">{longDate.format(parseKey(d))}</span>
                  <span className={isMomentDone(e, "am") ? "" : "opacity-25 grayscale"} title="Día">
                    ☀️
                  </span>
                  <span className={isMomentDone(e, "pm") ? "" : "opacity-25 grayscale"} title="Noche">
                    🌙
                  </span>
                  <span className={`w-20 text-right text-xs ${isDayComplete(e) ? "text-emerald-600" : "text-stone-400"}`}>
                    {isDayComplete(e) ? "Completo" : d === today ? "En curso" : "Incompleto"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function Dot({ on }: { on: boolean }) {
  return <span className={`size-1.5 rounded-full ${on ? "bg-emerald-500" : "bg-stone-300 dark:bg-stone-700"}`} />;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-[11px] leading-tight text-stone-500">{label}</p>
    </div>
  );
}
