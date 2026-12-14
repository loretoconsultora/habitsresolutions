"use client";

import { useState } from "react";
import MilestoneBanner from "@/components/MilestoneBanner";
import { armsCongrats, gymCongrats } from "@/lib/celebrations";
import { type AppState, addDays, parseKey, todayKey, useAppState, weekStart } from "@/lib/store";
import {
  ARM_REPS,
  GYM_START_WEEK,
  GYM_WEEKLY_GOAL,
  addExtra,
  armsComplete,
  armsDone,
  armsStreak,
  deleteExtra,
  extrasInWeek,
  gymCount,
  gymWeekStreak,
  knownDisciplines,
  recommendations,
  setArmNames,
  toggleArm,
  toggleGym,
} from "@/lib/exercise";

const dayName = new Intl.DateTimeFormat("es", { weekday: "short" });
const longDate = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" });
const shortDate = new Intl.DateTimeFormat("es", { day: "numeric", month: "short" });

const card = "rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900";
const short = (d: string) => dayName.format(parseKey(d)).replace(".", "");

export default function ExerciseApp() {
  const state = useAppState();
  // null = semana/día actual; la fecha solo se calcula en el navegador
  const [pickedWeek, setWeek] = useState<string | null>(null);
  const [pickedDay, setDay] = useState<string | null>(null);
  const [prefill, setPrefill] = useState("");

  if (!state) return <div className="py-24 text-center text-stone-400">Cargando…</div>;

  const today = todayKey();
  const thisWeek = weekStart(today);
  const week = pickedWeek ?? thisWeek;
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const selected = pickedDay && days.includes(pickedDay) ? pickedDay : days.includes(today) ? today : days[6];
  const recs = recommendations(state, today);

  const goWeek = (w: string) => {
    setWeek(w);
    setDay(null);
  };

  const arms = armsStreak(state, today);
  const gym = gymWeekStreak(state, today);

  return (
    <div className="flex flex-col gap-6">
      <MilestoneBanner streak={arms} text={armsCongrats(arms)} unit="días de brazos" />
      <MilestoneBanner streak={gym} text={gymCongrats(gym)} unit="semanas de gym" />
      {recs.length > 0 && (
        <div className="rounded-3xl bg-gradient-to-br from-violet-400 to-indigo-500 p-5 text-white shadow-lg shadow-indigo-500/20">
          <p className="font-semibold">⭐ Recordatorio de la semana</p>
          <p className="mt-1 text-sm opacity-90">La semana pasada disfrutaste estas clases. ¡Inclúyelas esta semana!</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {recs.map((r) => (
              <button
                key={r.discipline}
                onClick={() => {
                  goWeek(thisWeek);
                  setPrefill(r.discipline);
                  document.getElementById("extra-form")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="rounded-full bg-white/20 px-3 py-1 text-sm font-medium hover:bg-white/30"
              >
                {r.discipline} · {"★".repeat(r.rating)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Semana */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => goWeek(addDays(week, -7))}
          disabled={week <= GYM_START_WEEK}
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

      <ArmsSection state={state} days={days} selected={selected} today={today} onSelect={setDay} />
      <GymSection state={state} days={days} week={week} today={today} />
      <ExtrasSection state={state} days={days} week={week} today={today} prefill={prefill} onPrefillUsed={() => setPrefill("")} />
    </div>
  );
}

// ---------------------------------------------------------------- Brazos

function ArmsSection({
  state,
  days,
  selected,
  today,
  onSelect,
}: {
  state: AppState;
  days: string[];
  selected: string;
  today: string;
  onSelect: (d: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const streak = armsStreak(state, today);
  const done = armsDone(state, selected);
  const editable = selected <= today;
  const names = state.exercise.armNames;

  return (
    <section className={card}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">💪 Ejercicios de brazo</h2>
          <p className="text-xs text-stone-500">
            Todos los días · 3 ejercicios × {ARM_REPS} reps · 🔥 {streak} {streak === 1 ? "día" : "días"} seguidos
          </p>
        </div>
        <button onClick={() => setEditing(!editing)} className="text-xs text-stone-500 underline underline-offset-2">
          {editing ? "Cerrar" : "Editar nombres"}
        </button>
      </div>

      {editing ? (
        <NamesForm names={names} onDone={() => setEditing(false)} />
      ) : (
        <>
          <div className="mt-4 grid grid-cols-7 gap-1">
            {days.map((d) => {
              const n = armsDone(state, d).length;
              return (
                <button
                  key={d}
                  onClick={() => onSelect(d)}
                  aria-pressed={selected === d}
                  className={`flex flex-col items-center gap-1 rounded-xl py-2 text-xs ${
                    selected === d ? "bg-sky-100 ring-2 ring-sky-400 dark:bg-sky-950/60" : "hover:bg-stone-100 dark:hover:bg-stone-800"
                  } ${d > today ? "opacity-40" : ""}`}
                >
                  <span className="uppercase text-stone-500">{short(d)}</span>
                  <span className={`font-semibold ${d === today ? "text-sky-600 dark:text-sky-400" : ""}`}>
                    {parseKey(d).getDate()}
                  </span>
                  <span className="text-[10px]">{armsComplete(state, d) ? "✅" : `${n}/3`}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-sm font-medium first-letter:uppercase">
            {selected === today ? "Hoy · " : ""}
            {longDate.format(parseKey(selected))}
          </p>
          {!editable && <p className="mt-1 text-xs text-stone-400">Podrás registrarlo ese día.</p>}
          <ul className="mt-2 flex flex-col gap-2">
            {names.map((name, i) => {
              const checked = done.includes(i);
              return (
                <li key={i}>
                  <label
                    className={`flex items-center gap-3 rounded-xl border p-3 text-sm ${
                      checked
                        ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40"
                        : "border-stone-200 dark:border-stone-800"
                    } ${editable ? "cursor-pointer" : "opacity-50"}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!editable}
                      onChange={() => toggleArm(selected, i)}
                      className="size-5 accent-emerald-500"
                    />
                    <span className="flex-1">{name}</span>
                    <span className="text-xs text-stone-500">{ARM_REPS} reps</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {armsComplete(state, selected) && (
            <p className="mt-3 text-sm font-medium text-emerald-600">¡Brazos listos por hoy! 💪</p>
          )}
        </>
      )}
    </section>
  );
}

function NamesForm({ names, onDone }: { names: string[]; onDone: () => void }) {
  const [values, setValues] = useState(names);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setArmNames(values.map((v, i) => v.trim() || names[i]));
        onDone();
      }}
      className="mt-4 flex flex-col gap-2"
    >
      {values.map((v, i) => (
        <input
          key={i}
          value={v}
          onChange={(e) => setValues(values.map((x, j) => (j === i ? e.target.value : x)))}
          placeholder={`Ejercicio ${i + 1}`}
          maxLength={60}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-400 dark:border-stone-700 dark:bg-stone-900"
        />
      ))}
      <button type="submit" className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white dark:bg-stone-100 dark:text-stone-900">
        Guardar nombres
      </button>
    </form>
  );
}

// ---------------------------------------------------------------- Gym

function GymSection({ state, days, week, today }: { state: AppState; days: string[]; week: string; today: string }) {
  const count = gymCount(state, week);
  const met = count >= GYM_WEEKLY_GOAL;
  const streak = gymWeekStreak(state, today);
  const remainingDays = days.filter((d) => d >= today).length - (state.exercise.gym.includes(today) ? 1 : 0);
  const missing = Math.max(0, GYM_WEEKLY_GOAL - count);

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">🏋️ Gym</h2>
      <p className="text-xs text-stone-500">
        Mínimo {GYM_WEEKLY_GOAL} días por semana (lunes a domingo) · 🔥 {streak} {streak === 1 ? "semana" : "semanas"} seguidas
      </p>

      <div className="mt-4 flex items-end justify-between">
        <p className="text-3xl font-bold">
          {count}
          <span className="text-lg font-medium text-stone-400">/{GYM_WEEKLY_GOAL}</span>
        </p>
        <p className={`text-sm font-medium ${met ? "text-emerald-600" : "text-stone-500"}`}>
          {met
            ? "¡Meta semanal cumplida! 🎉"
            : week === weekStart(today)
              ? `Faltan ${missing} ${missing === 1 ? "día" : "días"} · quedan ${remainingDays} ${remainingDays === 1 ? "día" : "días"} en la semana`
              : `Faltaron ${missing} ${missing === 1 ? "día" : "días"}`}
        </p>
      </div>
      <div className="mt-2 flex gap-1">
        {Array.from({ length: GYM_WEEKLY_GOAL }, (_, i) => (
          <div key={i} className={`h-2 flex-1 rounded-full ${i < count ? "bg-emerald-500" : "bg-stone-200 dark:bg-stone-800"}`} />
        ))}
      </div>

      <p className="mt-4 text-xs text-stone-500">Toca los días en que fuiste:</p>
      <div className="mt-2 grid grid-cols-7 gap-1">
        {days.map((d) => {
          const on = state.exercise.gym.includes(d);
          const future = d > today;
          return (
            <button
              key={d}
              onClick={() => toggleGym(d)}
              disabled={future}
              aria-pressed={on}
              aria-label={`${longDate.format(parseKey(d))}: ${on ? "fui al gym" : "sin gym"}`}
              className={`flex flex-col items-center gap-1 rounded-xl border-2 py-2 text-xs transition ${
                on
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-stone-200 hover:border-stone-400 dark:border-stone-700"
              } ${future ? "opacity-30" : ""} ${d === today && !on ? "border-emerald-300" : ""}`}
            >
              <span className="uppercase">{short(d)}</span>
              <span className="font-semibold">{parseKey(d).getDate()}</span>
              <span>{on ? "🏋️" : "·"}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Extras

function ExtrasSection({
  state,
  days,
  week,
  today,
  prefill,
  onPrefillUsed,
}: {
  state: AppState;
  days: string[];
  week: string;
  today: string;
  prefill: string;
  onPrefillUsed: () => void;
}) {
  const extras = extrasInWeek(state, week);
  const options = days.filter((d) => d <= today);

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">✨ Actividades extra</h2>
      <p className="text-xs text-stone-500">
        Clases complementarias. Las que califiques con 4 o 5 estrellas te las recordaré la siguiente semana.
      </p>

      {extras.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-2">
          {extras.map((x) => (
            <li key={x.id} className="flex items-center gap-3 rounded-xl bg-stone-50 px-3 py-2 text-sm dark:bg-stone-800/60">
              <span className="w-16 text-xs text-stone-500 first-letter:uppercase">
                {short(x.date)} {parseKey(x.date).getDate()}
              </span>
              <span className="flex-1 font-medium">{x.discipline}</span>
              <span className="text-amber-500" aria-label={`${x.rating} de 5 estrellas`}>
                {"★".repeat(x.rating)}
                <span className="text-stone-300 dark:text-stone-600">{"★".repeat(5 - x.rating)}</span>
              </span>
              <button
                onClick={() => {
                  if (confirm(`¿Eliminar ${x.discipline}?`)) deleteExtra(x.id);
                }}
                className="p-1 text-stone-400 hover:text-red-600"
                aria-label={`Eliminar ${x.discipline}`}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-stone-400">Sin actividades extra esta semana.</p>
      )}

      {options.length > 0 && (
        <ExtraForm
          // reinicia el formulario al cambiar de semana o al usar un recordatorio
          key={`${week}-${prefill}`}
          options={options}
          defaultDate={options.includes(today) ? today : options[options.length - 1]}
          known={knownDisciplines(state)}
          prefill={prefill}
          onSaved={onPrefillUsed}
        />
      )}
    </section>
  );
}

function ExtraForm({
  options,
  defaultDate,
  known,
  prefill,
  onSaved,
}: {
  options: string[];
  defaultDate: string;
  known: string[];
  prefill: string;
  onSaved: () => void;
}) {
  const [discipline, setDiscipline] = useState(prefill);
  const [date, setDate] = useState(defaultDate);
  const [rating, setRating] = useState(0);
  const valid = discipline.trim() && rating > 0;

  return (
    <form
      id="extra-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        addExtra(date, discipline.trim(), rating);
        setDiscipline("");
        setRating(0);
        onSaved();
      }}
      className="mt-4 flex flex-col gap-3 rounded-xl border border-dashed border-stone-300 p-3 dark:border-stone-700"
    >
      <p className="text-sm font-medium">Agregar actividad</p>
      <input
        value={discipline}
        onChange={(e) => setDiscipline(e.target.value)}
        list="disciplinas"
        placeholder="Disciplina (ej. Pilates, Yoga, Box)"
        maxLength={60}
        className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-violet-400 dark:border-stone-700 dark:bg-stone-900"
      />
      <datalist id="disciplinas">
        {known.map((k) => (
          <option key={k} value={k} />
        ))}
      </datalist>
      <select
        value={date}
        onChange={(e) => setDate(e.target.value)}
        className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm first-letter:uppercase dark:border-stone-700 dark:bg-stone-900"
      >
        {options.map((d) => (
          <option key={d} value={d}>
            {longDate.format(parseKey(d))}
          </option>
        ))}
      </select>
      <div>
        <p className="mb-1 text-xs text-stone-500">¿Qué tanto te gustó?</p>
        <div className="flex gap-1" role="radiogroup" aria-label="Calificación">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`}
              onClick={() => setRating(n)}
              className={`text-3xl leading-none transition hover:scale-110 ${n <= rating ? "text-amber-400" : "text-stone-300 dark:text-stone-600"}`}
            >
              ★
            </button>
          ))}
        </div>
      </div>
      <button
        type="submit"
        disabled={!valid}
        className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900"
      >
        Guardar actividad
      </button>
    </form>
  );
}
