"use client";

import { useState } from "react";
import MilestoneBanner from "@/components/MilestoneBanner";
import { type HobbyEntry, addDays, parseKey, todayKey, useAppState } from "@/lib/store";
import {
  type HobbyConfig,
  type HobbyId,
  addEntry,
  deleteEntry,
  entries,
  entriesInPeriod,
  getHobby,
  hobbyStreak,
  isEnabled,
  periodEnd,
  periodMet,
  periodStart,
  plural,
  streakCongrats,
  toggleDay,
} from "@/lib/hobbies";

const dayName = new Intl.DateTimeFormat("es", { weekday: "short" });
const longDate = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" });
const shortDate = new Intl.DateTimeFormat("es", { day: "numeric", month: "short" });
const fullDate = new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric" });

const card = "rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900";
const short = (d: string) => dayName.format(parseKey(d)).replace(".", "");

export default function HobbyApp({ id }: { id: HobbyId }) {
  const h = getHobby(id);
  const state = useAppState();
  // null = periodo actual; la fecha solo se calcula en el navegador
  const [picked, setPicked] = useState<string | null>(null);

  if (!state) return <div className="py-24 text-center text-stone-400">Cargando…</div>;

  const today = todayKey();

  if (!isEnabled(h, today)) {
    return (
      <div className={`${card} py-12 text-center`}>
        <p className="text-5xl">🔒</p>
        <p className="mt-4 text-lg font-semibold">Próximamente</p>
        <p className="mt-1 text-stone-500">Esta sección se habilita el {fullDate.format(parseKey(h.start))}.</p>
        <p className="mt-3 text-sm text-stone-400">Meta: {h.goalText.toLowerCase()}.</p>
      </div>
    );
  }

  const current = periodStart(h, today);
  const start = picked ?? current;
  const end = periodEnd(h, start);
  const len = 7 * h.periodWeeks;
  const days = Array.from({ length: len }, (_, i) => addDays(start, i));
  const inPeriod = entriesInPeriod(state, h, start);
  const count = inPeriod.length;
  const streak = hobbyStreak(state, h, today);
  const total = entries(state, h).length;
  const isCurrent = start === current;
  const missing = h.goal === null ? 0 : Math.max(0, h.goal - count);

  const history: string[] = [];
  for (let p = current; p >= h.start; p = addDays(p, -len)) history.push(p);

  return (
    <div className="flex flex-col gap-6">
      <MilestoneBanner streak={streak} text={streakCongrats(h, streak)} unit={h.periodUnit[1]} />

      <div className="grid grid-cols-3 gap-3">
        <Stat value={h.goal === null ? String(count) : `${count}/${h.goal}`} label={`Este periodo`} />
        <Stat value={h.goal === null ? "—" : String(streak)} label={`Racha (${h.periodUnit[1]})`} />
        <Stat value={String(total)} label={`Total de ${h.unit[1]}`} />
      </div>

      <section className={card}>
        <p className="text-sm text-stone-500">🎯 {h.goalText}</p>

        <div className="mt-3 flex items-center justify-between">
          <button
            onClick={() => setPicked(addDays(start, -len))}
            disabled={start <= h.start}
            className="rounded-lg px-3 py-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30 dark:hover:bg-stone-800"
            aria-label="Periodo anterior"
          >
            ←
          </button>
          <p className="text-sm font-medium">
            {isCurrent ? `Esta ${h.periodUnit[0]} · ` : ""}
            {shortDate.format(parseKey(start))} – {shortDate.format(parseKey(end))}
          </p>
          <button
            onClick={() => setPicked(addDays(start, len))}
            disabled={isCurrent}
            className="rounded-lg px-3 py-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30 dark:hover:bg-stone-800"
            aria-label="Periodo siguiente"
          >
            →
          </button>
        </div>

        {h.goal !== null && (
          <>
            <div className="mt-3 flex gap-1">
              {Array.from({ length: h.goal }, (_, i) => (
                <div key={i} className={`h-2 flex-1 rounded-full ${i < count ? "bg-emerald-500" : "bg-stone-200 dark:bg-stone-800"}`} />
              ))}
            </div>
            <p className={`mt-2 text-sm font-medium ${count >= h.goal ? "text-emerald-600" : "text-stone-500"}`}>
              {count >= h.goal
                ? `¡Meta de la ${h.periodUnit[0]} cumplida! 🎉`
                : isCurrent
                  ? `Te ${missing === 1 ? "falta" : "faltan"} ${plural(missing, h.unit)} · cierra el ${longDate.format(parseKey(end))}`
                  : `Faltaron ${plural(missing, h.unit)}`}
            </p>
          </>
        )}

        {h.mode === "dia" ? (
          <>
            <p className="mt-4 text-xs text-stone-500">Toca los días que {h.id === "patinaje" ? "asististe" : "practicaste"}:</p>
            <div className="mt-2 grid grid-cols-7 gap-1">
              {days.map((d) => {
                const on = inPeriod.some((e) => e.date === d);
                const future = d > today;
                return (
                  <button
                    key={d}
                    onClick={() => toggleDay(h, d)}
                    disabled={future}
                    aria-pressed={on}
                    aria-label={`${longDate.format(parseKey(d))}: ${on ? "registrado" : "sin registro"}`}
                    className={`flex flex-col items-center gap-1 rounded-xl border-2 py-2 text-xs transition ${
                      on ? "border-emerald-500 bg-emerald-500 text-white" : "border-stone-200 hover:border-stone-400 dark:border-stone-700"
                    } ${future ? "opacity-30" : ""}`}
                  >
                    <span className="uppercase">{short(d)}</span>
                    <span className="font-semibold">{parseKey(d).getDate()}</span>
                    <span>{on ? h.icon : "·"}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          h.mode === "slots" ? (
            <SlotsLog h={h} days={days.filter((d) => d <= today)} entries={inPeriod} today={today} key={start} />
          ) : (
            <WorkLog h={h} days={days.filter((d) => d <= today)} entries={inPeriod} today={today} key={start} />
          )
        )}
      </section>

      {h.goal !== null && history.length > 1 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Historial</h2>
          <ul className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
            {history.map((p) => {
              const n = entriesInPeriod(state, h, p).length;
              const met = periodMet(state, h, p);
              return (
                <li key={p}>
                  <button
                    onClick={() => setPicked(p)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-stone-50 dark:hover:bg-stone-800/50"
                  >
                    <span className="flex-1">
                      {shortDate.format(parseKey(p))} – {shortDate.format(parseKey(periodEnd(h, p)))}
                    </span>
                    <span className="text-stone-500">{plural(n, h.unit)}</span>
                    <span className={`w-20 text-right text-xs ${met ? "text-emerald-600" : "text-stone-400"}`}>
                      {met ? "Cumplida ✓" : p === current ? "En curso" : "No cumplida"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

const field =
  "rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-fuchsia-400 dark:border-stone-700 dark:bg-stone-900";

function EntryDetails({ h, e }: { h: HobbyConfig; e: HobbyEntry }) {
  return (
    <span className="flex-1">
      <span className="font-medium">{e.note || `Sin título`}</span>
      <span className="block text-xs text-stone-500 first-letter:uppercase">{longDate.format(parseKey(e.date))}</span>
      {(h.extraFields ?? []).map((f) =>
        e.details?.[f.key] ? (
          <span key={f.key} className="mt-1 block whitespace-pre-line text-xs text-stone-600 dark:text-stone-400">
            <span className="font-medium">{f.label}:</span> {e.details[f.key]}
          </span>
        ) : null,
      )}
    </span>
  );
}

function EntryForm({
  h,
  days,
  today,
  onSaved,
  onCancel,
}: {
  h: HobbyConfig;
  days: string[];
  today: string;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const [note, setNote] = useState("");
  const [details, setDetails] = useState<Record<string, string>>({});
  const fields = h.extraFields ?? [];
  const valid = !h.titleRequired || note.trim() !== "";
  const [date, setDate] = useState(days.includes(today) ? today : days[days.length - 1] ?? today);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        const clean = Object.fromEntries(fields.map((f) => [f.key, (details[f.key] ?? "").trim()]).filter(([, v]) => v));
        addEntry(h, date, note.trim(), fields.length ? clean : undefined);
        setNote("");
        setDetails({});
        onSaved?.();
      }}
      className="flex flex-col gap-2 rounded-xl border border-dashed border-stone-300 p-3 dark:border-stone-700"
    >
      <p className="text-sm font-medium">Registrar {h.unit[0]}</p>
      <input
        autoFocus={!!onCancel}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={h.titleLabel ?? "¿Qué hiciste? (opcional)"}
        aria-label={h.titleLabel}
        maxLength={120}
        className={field}
      />
      {fields.map((f) =>
        f.multiline === false ? (
          <input
            key={f.key}
            value={details[f.key] ?? ""}
            onChange={(e) => setDetails({ ...details, [f.key]: e.target.value })}
            placeholder={f.label}
            aria-label={f.label}
            maxLength={120}
            className={field}
          />
        ) : (
          <textarea
            key={f.key}
            value={details[f.key] ?? ""}
            onChange={(e) => setDetails({ ...details, [f.key]: e.target.value })}
            placeholder={f.label}
            aria-label={f.label}
            rows={3}
            maxLength={1000}
            className={field}
          />
        ),
      )}
      <select value={date} onChange={(e) => setDate(e.target.value)} className={field} aria-label="Fecha">
        {days.map((d) => (
          <option key={d} value={d}>
            {longDate.format(parseKey(d))}
          </option>
        ))}
      </select>
      <div className="flex gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="flex-1 rounded-xl border border-stone-300 px-4 py-2 text-sm dark:border-stone-700">
            Cancelar
          </button>
        )}
        <button
          type="submit"
          disabled={!valid}
          className="flex-1 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900"
        >
          Guardar
        </button>
      </div>
    </form>
  );
}

function WorkLog({ h, days, entries: list, today }: { h: HobbyConfig; days: string[]; entries: HobbyEntry[]; today: string }) {
  return (
    <div className="mt-4 flex flex-col gap-3">
      {list.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {list.map((e) => (
            <li key={e.id} className="flex items-start gap-3 rounded-xl bg-stone-50 px-3 py-2 text-sm dark:bg-stone-800/60">
              <span className="text-lg">{h.icon}</span>
              <EntryDetails h={h} e={e} />
              <button
                onClick={() => {
                  if (confirm("¿Eliminar este registro?")) deleteEntry(h, e.id);
                }}
                className="p-1 text-stone-400 hover:text-red-600"
                aria-label="Eliminar"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-stone-400">Aún no hay {h.unit[1]} en este periodo.</p>
      )}
      {days.length > 0 && <EntryForm h={h} days={days} today={today} />}
    </div>
  );
}

/** Casillas por registro: al marcar una vacía se abre el formulario; al desmarcar se elimina el registro. */
function SlotsLog({ h, days, entries: list, today }: { h: HobbyConfig; days: string[]; entries: HobbyEntry[]; today: string }) {
  const [open, setOpen] = useState(false);
  const empty = Math.max(1, (h.goal ?? 1) - list.length);
  const canAdd = days.length > 0;

  return (
    <div className="mt-4 flex flex-col gap-2">
      {list.map((e) => (
        <label
          key={e.id}
          className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm dark:border-emerald-800 dark:bg-emerald-950/40"
        >
          <input
            type="checkbox"
            checked
            onChange={() => {
              if (confirm(`¿Desmarcar y eliminar “${e.note}”?`)) deleteEntry(h, e.id);
            }}
            className="mt-0.5 size-5 accent-emerald-500"
          />
          <EntryDetails h={h} e={e} />
        </label>
      ))}
      {canAdd &&
        Array.from({ length: empty }, (_, i) =>
          open && i === 0 ? (
            <EntryForm key="form" h={h} days={days} today={today} onSaved={() => setOpen(false)} onCancel={() => setOpen(false)} />
          ) : (
            <label
              key={i}
              className={`flex items-center gap-3 rounded-xl border border-stone-200 p-3 text-sm dark:border-stone-800 ${
                open ? "opacity-50" : "cursor-pointer"
              }`}
            >
              <input
                type="checkbox"
                checked={false}
                disabled={open}
                onChange={() => setOpen(true)}
                className="size-5 accent-emerald-500"
              />
              <span className="text-stone-500">
                {list.length + i < (h.goal ?? 0)
                  ? `${h.unit[0][0].toUpperCase()}${h.unit[0].slice(1)} ${list.length + i + 1}`
                  : `Otro ${h.unit[0]} (extra)`}
              </span>
            </label>
          ),
        )}
      {!canAdd && list.length === 0 && <p className="text-sm text-stone-400">Aún no hay {h.unit[1]} en este periodo.</p>}
    </div>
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
