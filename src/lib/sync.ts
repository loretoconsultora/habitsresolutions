"use client";

import { useSyncExternalStore } from "react";
import { type AppState, clearLocal, currentState, loadFromCloud, setChangeHandler } from "@/lib/store";

export type ProfileRef = { id: string; name: string };

export type Session =
  | { status: "loading" }
  | { status: "local" } // la nube no está configurada: se guarda solo en este navegador
  | { status: "out" }
  | { status: "in"; profile: ProfileRef };

export type SaveStatus = "saved" | "saving" | "error";

type Snapshot = { session: Session; save: SaveStatus };

let snap: Snapshot = { session: { status: "loading" }, save: "saved" };
const listeners = new Set<() => void>();
const LOADING: Snapshot = { session: { status: "loading" }, save: "saved" };

function set(patch: Partial<Snapshot>) {
  snap = { ...snap, ...patch };
  listeners.forEach((l) => l());
}

export function useSync(): Snapshot {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => snap,
    () => LOADING,
  );
}

// ---------- Subida de cambios ----------

let timer: ReturnType<typeof setTimeout> | null = null;
let pending: AppState | null = null;
let lastUpdatedAt: string | null = null;

async function flush(keepalive = false) {
  if (timer) clearTimeout(timer);
  timer = null;
  const data = pending;
  if (!data) return;
  pending = null;
  set({ save: "saving" });
  try {
    const res = await fetch("/api/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
      keepalive,
    });
    if (res.status === 401) {
      set({ session: { status: "out" }, save: "saved" });
      return;
    }
    if (!res.ok) throw new Error(String(res.status));
    lastUpdatedAt = (await res.json()).updatedAt;
    set({ save: pending ? "saving" : "saved" });
  } catch {
    // se reintenta con los datos más recientes
    pending = pending ?? data;
    set({ save: "error" });
    timer = setTimeout(() => flush(), 5000);
  }
}

function schedule(s: AppState) {
  if (snap.session.status !== "in") return;
  pending = s;
  set({ save: "saving" });
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => flush(), 800);
}

// ---------- Descarga ----------

function applyCloud(profile: ProfileRef, data: unknown, updatedAt: string) {
  lastUpdatedAt = updatedAt;
  const d = (data && typeof data === "object" ? data : {}) as Partial<AppState>;
  loadFromCloud({ ...d, profile: { ...(d.profile ?? {}), name: profile.name } });
}

async function refresh() {
  if (snap.session.status !== "in" || pending) return;
  try {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.status === 401) return set({ session: { status: "out" } });
    if (!res.ok) return;
    const { data, updatedAt } = await res.json();
    if (updatedAt !== lastUpdatedAt && !pending) applyCloud(snap.session.profile, data, updatedAt);
  } catch {
    /* sin conexión: se usa lo local */
  }
}

// ---------- Sesión ----------

let started = false;

export async function startSync() {
  if (started) return;
  started = true;
  setChangeHandler(schedule);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refresh();
    else if (pending) flush(true);
  });
  window.addEventListener("focus", () => refresh());

  try {
    const res = await fetch("/api/session", { cache: "no-store" });
    const body = await res.json();
    if (!body.configured) return set({ session: { status: "local" } });
    if (!body.profile) return set({ session: { status: "out" } });
    set({ session: { status: "in", profile: body.profile } });
    await refresh();
  } catch {
    // sin conexión al abrir: se trabaja con lo local
    set({ session: { status: "local" } });
  }
}

type AuthResult = { ok: true } | { ok: false; error: string };

async function auth(url: string, body: unknown): Promise<AuthResult> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
      const extra = typeof json.remaining === "number" ? ` (te quedan ${json.remaining} intentos)` : "";
      return { ok: false, error: `${json.error ?? "Algo salió mal"}${extra}` };
    }
    applyCloud(json.profile, json.data, json.updatedAt);
    set({ session: { status: "in", profile: json.profile }, save: "saved" });
    return { ok: true };
  } catch {
    return { ok: false, error: "Sin conexión. Revisa tu internet e intenta de nuevo." };
  }
}

export function login(id: string, pin: string) {
  return auth("/api/login", { id, pin });
}

/** Crea el perfil y sube los registros que ya hay en este navegador. */
export function createProfile(name: string, pin: string) {
  const local = currentState();
  return auth("/api/profiles", { name, pin, data: { ...local, profile: { name } } });
}

export async function logout() {
  if (pending) await flush();
  await fetch("/api/logout", { method: "POST" }).catch(() => {});
  lastUpdatedAt = null;
  clearLocal();
  set({ session: { status: "out" }, save: "saved" });
}

export async function fetchProfiles(): Promise<ProfileRef[] | null> {
  try {
    const res = await fetch("/api/profiles", { cache: "no-store" });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}
