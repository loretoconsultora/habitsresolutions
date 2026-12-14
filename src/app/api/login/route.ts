import { NextResponse, type NextRequest } from "next/server";
import { LOCK_MINUTES, MAX_ATTEMPTS, isValidPin, setSession, verifyPin } from "@/lib/server/auth";
import { error, readBody } from "@/lib/server/http";
import { getProfile, isConfigured, saveProfile } from "@/lib/server/storage";

/** Entra a un perfil con su PIN. Tras 5 intentos fallidos se bloquea 15 minutos. */
export async function POST(req: NextRequest) {
  if (!isConfigured()) return error("La nube no está configurada", 503);
  const body = await readBody<{ id: string; pin: string }>(req);
  const p = typeof body.id === "string" ? await getProfile(body.id) : null;
  if (!p) return error("Perfil no encontrado", 404);

  if (p.lockedUntil && new Date(p.lockedUntil) > new Date()) {
    return error("Demasiados intentos. Intenta más tarde.", 423, { lockedUntil: p.lockedUntil });
  }

  if (!isValidPin(body.pin) || !verifyPin(body.pin, p.pinHash)) {
    const attempts = p.failedAttempts + 1;
    const locked = attempts >= MAX_ATTEMPTS;
    await saveProfile({
      ...p,
      failedAttempts: locked ? 0 : attempts,
      lockedUntil: locked ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null,
    });
    return locked
      ? error(`Demasiados intentos. Espera ${LOCK_MINUTES} minutos.`, 423)
      : error("PIN incorrecto", 401, { remaining: MAX_ATTEMPTS - attempts });
  }

  if (p.failedAttempts || p.lockedUntil) await saveProfile({ ...p, failedAttempts: 0, lockedUntil: null });
  const res = NextResponse.json({ profile: { id: p.id, name: p.name }, data: p.data, updatedAt: p.updatedAt });
  await setSession(res, p.id);
  return res;
}
