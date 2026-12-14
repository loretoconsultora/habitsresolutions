"use client";

import { useEffect, useState } from "react";
import { currentState, hasLocalData } from "@/lib/store";
import { type ProfileRef, createProfile, fetchProfiles, login, startSync, useSync } from "@/lib/sync";

/** Muestra la lista de perfiles hasta que se entra con PIN; luego la app. */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, save } = useSync();

  useEffect(() => {
    startSync();
  }, []);

  if (session.status === "loading") {
    return <div className="py-24 text-center text-stone-400">Cargando…</div>;
  }
  if (session.status === "out") return <ProfilePicker />;

  return (
    <>
      {children}
      {session.status === "in" && <SaveBadge save={save} />}
    </>
  );
}

function SaveBadge({ save }: { save: "saved" | "saving" | "error" }) {
  const text = save === "saving" ? "Guardando…" : save === "error" ? "Sin conexión · reintentando" : "Guardado en la nube";
  return (
    <div
      role="status"
      className={`pointer-events-none fixed bottom-3 right-3 rounded-full px-3 py-1 text-xs shadow-sm ring-1 ${
        save === "error"
          ? "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-800"
          : "bg-white/90 text-stone-500 ring-stone-200 dark:bg-stone-900/90 dark:ring-stone-800"
      }`}
    >
      {save === "saved" ? "☁️ " : save === "saving" ? "⏳ " : "⚠️ "}
      {text}
    </div>
  );
}

// ---------------------------------------------------------------- Selección de perfil

function ProfilePicker() {
  const [profiles, setProfiles] = useState<ProfileRef[] | null | undefined>(undefined);
  const [chosen, setChosen] = useState<ProfileRef | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchProfiles().then(setProfiles);
  }, []);

  if (chosen) return <PinScreen profile={chosen} onBack={() => setChosen(null)} />;
  if (creating) return <CreateProfile onBack={() => setCreating(false)} />;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 px-4 pb-16 pt-16 text-center">
      <div>
        <p className="text-5xl">🌸</p>
        <h1 className="mt-3 text-2xl font-bold">¿Quién eres?</h1>
        <p className="mt-1 text-sm text-stone-500">Toca tu nombre para ver tu registro en cualquier dispositivo.</p>
      </div>

      {profiles === undefined && <p className="text-stone-400">Cargando perfiles…</p>}
      {profiles === null && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          No se pudieron cargar los perfiles. Revisa tu conexión y recarga la página.
        </p>
      )}

      {profiles && profiles.length > 0 && (
        <ul className="flex flex-col gap-2">
          {profiles.map((p) => (
            <li key={p.id}>
              <button
                onClick={() => setChosen(p)}
                className="flex w-full items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-left transition hover:border-rose-300 hover:shadow-sm dark:border-stone-800 dark:bg-stone-900"
              >
                <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-lg font-semibold text-white">
                  {p.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="flex-1 text-lg font-medium">{p.name}</span>
                <span className="text-stone-400">→</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {profiles && (
        <button
          onClick={() => setCreating(true)}
          className="rounded-2xl border-2 border-dashed border-stone-300 p-4 text-stone-600 hover:border-rose-300 dark:border-stone-700 dark:text-stone-300"
        >
          ＋ Crear mi perfil
        </button>
      )}
    </main>
  );
}

function PinScreen({ profile, onBack }: { profile: ProfileRef; onBack: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const press = async (digit: string) => {
    if (busy || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError("");
    if (next.length === 4) {
      setBusy(true);
      const r = await login(profile.id, next);
      if (!r.ok) {
        setError(r.error);
        setPin("");
        setBusy(false);
      }
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-xs flex-1 flex-col items-center gap-6 px-4 pb-16 pt-12 text-center">
      <button onClick={onBack} className="self-start text-sm text-stone-500 hover:text-stone-900 dark:hover:text-stone-100">
        ← Perfiles
      </button>
      <span className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-2xl font-semibold text-white">
        {profile.name.slice(0, 1).toUpperCase()}
      </span>
      <div>
        <h1 className="text-2xl font-bold">Hola, {profile.name}</h1>
        <p className="mt-1 text-sm text-stone-500">Escribe tu PIN de 4 dígitos</p>
      </div>
      <div className="flex gap-3" aria-label={`${pin.length} de 4 dígitos`}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`size-4 rounded-full border-2 ${i < pin.length ? "border-rose-500 bg-rose-500" : "border-stone-300 dark:border-stone-600"}`}
          />
        ))}
      </div>
      <p className="min-h-5 text-sm text-red-600" role="alert">
        {busy && !error ? "Entrando…" : error}
      </p>
      <div className="grid w-full grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <Key key={d} onClick={() => press(d)} disabled={busy}>
            {d}
          </Key>
        ))}
        <span />
        <Key onClick={() => press("0")} disabled={busy}>
          0
        </Key>
        <Key onClick={() => setPin(pin.slice(0, -1))} disabled={busy || !pin} label="Borrar">
          ⌫
        </Key>
      </div>
    </main>
  );
}

function Key({
  children,
  onClick,
  disabled,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="aspect-[4/3] rounded-2xl bg-white text-2xl font-medium shadow-sm ring-1 ring-stone-200 transition active:scale-95 disabled:opacity-40 dark:bg-stone-900 dark:ring-stone-800"
    >
      {children}
    </button>
  );
}

function CreateProfile({ onBack }: { onBack: () => void }) {
  const local = currentState();
  const [name, setName] = useState(local.profile.name);
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const withLocal = hasLocalData(local);

  const field =
    "rounded-xl border border-stone-200 bg-white px-4 py-3 text-center text-lg outline-none focus:border-rose-400 dark:border-stone-700 dark:bg-stone-900";
  const onlyDigits = (v: string) => v.replace(/\D/g, "").slice(0, 4);

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 pb-16 pt-12 text-center">
      <button onClick={onBack} className="self-start text-sm text-stone-500 hover:text-stone-900 dark:hover:text-stone-100">
        ← Perfiles
      </button>
      <h1 className="text-2xl font-bold">Crear mi perfil</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return setError("Escribe tu nombre");
          if (pin.length !== 4) return setError("El PIN debe tener 4 dígitos");
          if (pin !== pin2) return setError("Los PIN no coinciden");
          setBusy(true);
          const r = await createProfile(name.trim(), pin);
          if (!r.ok) {
            setError(r.error);
            setBusy(false);
          }
        }}
        className="flex flex-col gap-3"
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" maxLength={40} className={field} autoFocus />
        <input
          value={pin}
          onChange={(e) => setPin(onlyDigits(e.target.value))}
          placeholder="PIN de 4 dígitos"
          type="password"
          inputMode="numeric"
          autoComplete="new-password"
          className={field}
        />
        <input
          value={pin2}
          onChange={(e) => setPin2(onlyDigits(e.target.value))}
          placeholder="Repite tu PIN"
          type="password"
          inputMode="numeric"
          autoComplete="new-password"
          className={field}
        />
        {withLocal && (
          <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            Se guardarán en tu perfil los registros que ya tienes en este dispositivo.
          </p>
        )}
        <p className="min-h-5 text-sm text-red-600" role="alert">
          {error}
        </p>
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-stone-900 px-4 py-3 font-medium text-white disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900"
        >
          {busy ? "Creando…" : "Crear perfil"}
        </button>
      </form>
      <p className="text-xs text-stone-400">Guarda bien tu PIN: lo necesitarás para entrar desde otro dispositivo.</p>
    </main>
  );
}
