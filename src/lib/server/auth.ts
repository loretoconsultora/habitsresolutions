import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { sessionSecret } from "@/lib/server/storage";

export const COOKIE = "mb_session";
const MAX_AGE = 60 * 60 * 24 * 365; // 1 año

export const MAX_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

export function isValidPin(pin: unknown): pin is string {
  return typeof pin === "string" && /^\d{4}$/.test(pin);
}

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPin(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(pin, salt, 32);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function sign(value: string): Promise<string> {
  return createHmac("sha256", await sessionSecret()).update(value).digest("base64url");
}

export async function setSession(res: NextResponse, profileId: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const value = `${profileId}.${exp}`;
  res.cookies.set(COOKIE, `${value}.${await sign(value)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function clearSession(res: NextResponse) {
  res.cookies.set(COOKIE, "", { path: "/", maxAge: 0 });
}

/** Devuelve el id de perfil de la sesión, o null si no hay sesión válida. */
export async function sessionProfileId(req: NextRequest): Promise<string | null> {
  const raw = req.cookies.get(COOKIE)?.value;
  if (!raw) return null;
  const i = raw.lastIndexOf(".");
  const value = raw.slice(0, i);
  const sig = raw.slice(i + 1);
  const expected = await sign(value);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const dot = value.lastIndexOf(".");
  const id = value.slice(0, dot);
  const exp = value.slice(dot + 1);
  if (!id || Number(exp) < Date.now() / 1000) return null;
  return id;
}
