"use client";

import { useRef, useState } from "react";
import {
  CATEGORIES,
  type AppState,
  type Habit,
  addHabit,
  addResolution,
  bestStreak,
  completionRate,
  currentStreak,
  deleteHabit,
  deleteResolution,
  lastNDays,
  parseKey,
  replaceState,
  todayKey,
  toggleHabitDay,
  toggleResolutionAchieved,
  useAppState,
} from "@/lib/store";

type Tab = "hoy" | "propositos" | "progreso";

const TABS: { id: Tab; label: string }[] = [
  { id: "hoy", label: "Hoy" },
  { id: "propositos", label: "Propósitos" },
  { id: "progreso", label: "Progreso" },
];

const weekday = new Intl.DateTimeFormat("es", { weekday: "narrow" });
const longDate = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" });
const shortDate = new Intl.DateTimeFormat("es", { day: "numeric", month: "short" });

export default function HabitsApp() {
  const state = useAppState();
  const [tab, setTab] = useState<Tab>("hoy");

  if (!state) {
    return <div className="py-24 text-center text-stone-400">Cargando…</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex gap-1 rounded-2xl bg-stone-200/70 p-1 dark:bg-stone-800/70" aria-label="Secciones">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium transition ${
              tab === t.id
                ? "bg-white text-stone-900 shadow-sm dark:bg-stone-950 dark:text-stone-50"
                : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "hoy" && <TodayView state={state} />}
      {tab === "propositos" && <ResolutionsView state={state} />}
      {tab === "progreso" && <ProgressView state={state} />}
    </div>
  );
}

// ---------------------------------------------------------------- Hoy

function TodayView({ state }: { state: AppState }) {
  const today = todayKey();
  const doneToday = state.habits.filter((h) => h.done.includes(today)).length;
  const total = state.habits.length;
  const pct = total ? Math.round((doneToday / total) * 100) : 0;

  return (
    <section className="flex flex-col gap-5">
      <div className="rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 p-5 text-white shadow-lg shadow-orange-500/20">
        <p className="text-sm first-letter:uppercase opacity-90">{longDate.format(parseKey(today))}</p>
        <p className="mt-1 text-2xl font-semibold">
          {total === 0
            ? "Crea tu primer hábito"
            : doneToday === total
              ? "¡Día completo! 🎉"
              : `${doneToday} de ${total} hábitos cumplidos`}
        </p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/30">
          <div className="h-full rounded-full bg-white transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <ul className="flex flex-col gap-3">
        {state.habits.map((h) => (
          <HabitRow key={h.id} habit={h} state={state} today={today} />
        ))}
      </ul>

      <NewHabitForm state={state} />
    </section>
  );
}

function HabitRow({ habit, state, today }: { habit: Habit; state: AppState; today: string }) {
  const done = habit.done.includes(today);
  const streak = currentStreak(habit, today);
  const resolution = state.resolutions.find((r) => r.id === habit.resolutionId);
  const week = lastNDays(7, today);

  return (
    <li className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-center gap-3">
        <button
          onClick={() => toggleHabitDay(habit.id, today)}
          aria-pressed={done}
          aria-label={done ? `Desmarcar ${habit.name}` : `Marcar ${habit.name} como hecho hoy`}
          className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl transition active:scale-95 ${
            done
              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30"
              : "bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700"
          }`}
        >
          {done ? "✓" : habit.emoji}
        </button>
        <div className="min-w-0 flex-1">
          <p className={`truncate font-medium ${done ? "text-stone-400 line-through" : ""}`}>{habit.name}</p>
          <p className="truncate text-xs text-stone-500">
            {streak > 0 ? `🔥 ${streak} ${streak === 1 ? "día" : "días"} seguidos` : "Sin racha aún"}
            {resolution && ` · ${resolution.title}`}
          </p>
        </div>
        <button
          onClick={() => {
            if (confirm(`¿Eliminar el hábito "${habit.name}" y su historial?`)) deleteHabit(habit.id);
          }}
          className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 hover:text-red-600 dark:hover:bg-stone-800"
          aria-label={`Eliminar ${habit.name}`}
          title="Eliminar"
        >
          ✕
        </button>
      </div>
      <div className="mt-3 flex justify-between gap-1 pl-15">
        {week.map((d) => {
          const on = habit.done.includes(d);
          return (
            <button
              key={d}
              onClick={() => toggleHabitDay(habit.id, d)}
              title={shortDate.format(parseKey(d))}
              aria-label={`${shortDate.format(parseKey(d))}: ${on ? "hecho" : "pendiente"}`}
              className="flex flex-1 flex-col items-center gap-1"
            >
              <span className="text-[10px] uppercase text-stone-400">{weekday.format(parseKey(d))}</span>
              <span
                className={`size-6 rounded-full border-2 transition ${
                  on
                    ? "border-emerald-500 bg-emerald-500"
                    : "border-stone-200 hover:border-stone-400 dark:border-stone-700"
                } ${d === today ? "ring-2 ring-amber-400 ring-offset-2 ring-offset-white dark:ring-offset-stone-900" : ""}`}
              />
            </button>
          );
        })}
      </div>
    </li>
  );
}

const EMOJIS = ["✅", "💧", "🏃", "📚", "🧘", "🥗", "💤", "💰", "✍️", "🎸", "🚭", "📵"];

function NewHabitForm({ state }: { state: AppState }) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [resolutionId, setResolutionId] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const n = name.trim();
        if (!n) return;
        addHabit(n, emoji, resolutionId || null);
        setName("");
      }}
      className="flex flex-col gap-3 rounded-2xl border border-dashed border-stone-300 p-4 dark:border-stone-700"
    >
      <p className="text-sm font-medium">Nuevo hábito</p>
      <div className="flex flex-wrap gap-1">
        {EMOJIS.map((e) => (
          <button
            type="button"
            key={e}
            onClick={() => setEmoji(e)}
            aria-pressed={emoji === e}
            className={`grid size-9 place-items-center rounded-lg text-lg ${
              emoji === e ? "bg-amber-100 ring-2 ring-amber-400 dark:bg-amber-900/40" : "hover:bg-stone-100 dark:hover:bg-stone-800"
            }`}
          >
            {e}
          </button>
        ))}
      </div>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Ej. Tomar 2 litros de agua"
        maxLength={80}
        className="rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-amber-400 dark:border-stone-700 dark:bg-stone-900"
      />
      {state.resolutions.length > 0 && (
        <select
          value={resolutionId}
          onChange={(e) => setResolutionId(e.target.value)}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
        >
          <option value="">Sin propósito asociado</option>
          {state.resolutions.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title}
            </option>
          ))}
        </select>
      )}
      <button
        type="submit"
        disabled={!name.trim()}
        className="rounded-xl bg-stone-900 px-4 py-2 font-medium text-white disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900"
      >
        Agregar hábito
      </button>
    </form>
  );
}

// ---------------------------------------------------------------- Propósitos

function ResolutionsView({ state }: { state: AppState }) {
  const year = new Date().getMonth() >= 10 ? new Date().getFullYear() + 1 : new Date().getFullYear();
  const achieved = state.resolutions.filter((r) => r.achieved).length;

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold">Propósitos {year}</h2>
        <p className="text-sm text-stone-500">
          {state.resolutions.length === 0
            ? "Define qué quieres lograr y conéctalo con hábitos diarios."
            : `${achieved} de ${state.resolutions.length} logrados`}
        </p>
      </div>

      <ul className="flex flex-col gap-3">
        {state.resolutions.map((r) => {
          const habits = state.habits.filter((h) => h.resolutionId === r.id);
          const rate = habits.length
            ? habits.reduce((acc, h) => acc + completionRate(h, 30), 0) / habits.length
            : null;
          return (
            <li
              key={r.id}
              className={`rounded-2xl border p-4 ${
                r.achieved
                  ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40"
                  : "border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  onClick={() => toggleResolutionAchieved(r.id)}
                  aria-pressed={r.achieved}
                  aria-label={r.achieved ? "Marcar como pendiente" : "Marcar como logrado"}
                  className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 text-xs text-white ${
                    r.achieved ? "border-emerald-500 bg-emerald-500" : "border-stone-300 dark:border-stone-600"
                  }`}
                >
                  {r.achieved && "✓"}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`font-medium ${r.achieved ? "line-through opacity-60" : ""}`}>{r.title}</p>
                  <p className="mt-0.5 text-xs text-stone-500">
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 dark:bg-stone-800">{r.category}</span>
                  </p>
                  {r.why && <p className="mt-2 text-sm italic text-stone-600 dark:text-stone-400">“{r.why}”</p>}
                  {habits.length > 0 ? (
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-stone-500">
                        <span>{habits.map((h) => `${h.emoji} ${h.name}`).join(" · ")}</span>
                        <span>{Math.round((rate ?? 0) * 100)}% (30 días)</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                        <div className="h-full rounded-full bg-amber-500" style={{ width: `${(rate ?? 0) * 100}%` }} />
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-stone-400">Asocia un hábito desde la pestaña Hoy.</p>
                  )}
                </div>
                <button
                  onClick={() => {
                    if (confirm(`¿Eliminar el propósito "${r.title}"?`)) deleteResolution(r.id);
                  }}
                  className="rounded-lg p-1 text-stone-400 hover:text-red-600"
                  aria-label={`Eliminar ${r.title}`}
                  title="Eliminar"
                >
                  ✕
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <NewResolutionForm />
    </section>
  );
}

function NewResolutionForm() {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [why, setWhy] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const t = title.trim();
        if (!t) return;
        addResolution(t, category, why.trim());
        setTitle("");
        setWhy("");
      }}
      className="flex flex-col gap-3 rounded-2xl border border-dashed border-stone-300 p-4 dark:border-stone-700"
    >
      <p className="text-sm font-medium">Nuevo propósito</p>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Ej. Correr una carrera de 10 km"
        maxLength={100}
        className="rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-amber-400 dark:border-stone-700 dark:bg-stone-900"
      />
      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900"
      >
        {CATEGORIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <input
        value={why}
        onChange={(e) => setWhy(e.target.value)}
        placeholder="¿Por qué es importante para ti? (opcional)"
        maxLength={160}
        className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-stone-700 dark:bg-stone-900"
      />
      <button
        type="submit"
        disabled={!title.trim()}
        className="rounded-xl bg-stone-900 px-4 py-2 font-medium text-white disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900"
      >
        Agregar propósito
      </button>
    </form>
  );
}

// ---------------------------------------------------------------- Progreso

function ProgressView({ state }: { state: AppState }) {
  const today = todayKey();
  const fileRef = useRef<HTMLInputElement>(null);

  // 12 semanas alineadas a lunes
  const todayDate = parseKey(today);
  const offset = (todayDate.getDay() + 6) % 7; // 0 = lunes
  const days = lastNDays(7 * 11 + offset + 1, today);

  const ratioFor = (d: string) => {
    const active = state.habits.filter((h) => h.createdAt <= d);
    if (active.length === 0) return null;
    return active.filter((h) => h.done.includes(d)).length / active.length;
  };

  const totalChecks = state.habits.reduce((acc, h) => acc + h.done.length, 0);
  const best = state.habits.reduce((acc, h) => Math.max(acc, bestStreak(h)), 0);
  const rate30 = state.habits.length
    ? state.habits.reduce((acc, h) => acc + completionRate(h, 30, today), 0) / state.habits.length
    : 0;

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `habitos-${today}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (confirm("Esto reemplazará tus datos actuales. ¿Continuar?")) replaceState(data);
    } catch {
      alert("El archivo no es una copia de seguridad válida.");
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Cumplimiento 30 días" value={`${Math.round(rate30 * 100)}%`} />
        <Stat label="Mejor racha" value={`${best} ${best === 1 ? "día" : "días"}`} />
        <Stat label="Check-ins totales" value={String(totalChecks)} />
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
        <p className="mb-3 text-sm font-medium">Últimas 12 semanas</p>
        <div className="grid grid-flow-col grid-rows-7 gap-1">
          {days.map((d) => {
            const r = ratioFor(d);
            const bg =
              r === null || r === 0
                ? "bg-stone-100 dark:bg-stone-800"
                : r < 0.34
                  ? "bg-amber-200 dark:bg-amber-900"
                  : r < 0.67
                    ? "bg-amber-400 dark:bg-amber-700"
                    : r < 1
                      ? "bg-orange-500"
                      : "bg-emerald-500";
            return (
              <div
                key={d}
                title={`${shortDate.format(parseKey(d))}: ${r === null ? "sin hábitos" : `${Math.round(r * 100)}%`}`}
                className={`aspect-square rounded-[3px] ${bg}`}
              />
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-end gap-1 text-[10px] text-stone-400">
          Menos
          <span className="size-3 rounded-[3px] bg-stone-100 dark:bg-stone-800" />
          <span className="size-3 rounded-[3px] bg-amber-200 dark:bg-amber-900" />
          <span className="size-3 rounded-[3px] bg-amber-400 dark:bg-amber-700" />
          <span className="size-3 rounded-[3px] bg-orange-500" />
          <span className="size-3 rounded-[3px] bg-emerald-500" />
          Todo
        </div>
      </div>

      {state.habits.length > 0 && (
        <ul className="flex flex-col divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
          {state.habits.map((h) => (
            <li key={h.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="text-lg">{h.emoji}</span>
              <span className="flex-1 truncate">{h.name}</span>
              <span className="text-stone-500">🔥 {currentStreak(h, today)}</span>
              <span className="w-20 text-right text-stone-500">máx. {bestStreak(h)}</span>
              <span className="w-12 text-right font-medium">{Math.round(completionRate(h, 30, today) * 100)}%</span>
            </li>
          ))}
        </ul>
      )}

      <div className="rounded-2xl bg-stone-100 p-4 text-sm dark:bg-stone-900">
        <p className="text-stone-600 dark:text-stone-400">
          Tus datos se guardan solo en este navegador. Descarga una copia para no perderlos o para pasarlos a otro
          dispositivo.
        </p>
        <div className="mt-3 flex gap-2">
          <button onClick={exportData} className="rounded-xl bg-white px-3 py-2 font-medium shadow-sm dark:bg-stone-800">
            Descargar copia
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-xl bg-white px-3 py-2 font-medium shadow-sm dark:bg-stone-800"
          >
            Restaurar copia
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importData(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900">
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-[11px] leading-tight text-stone-500">{label}</p>
    </div>
  );
}
