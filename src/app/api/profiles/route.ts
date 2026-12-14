import { NextResponse, connection, type NextRequest } from "next/server";
import { hashPin, isValidPin, setSession } from "@/lib/server/auth";
import { error, json, readBody } from "@/lib/server/http";
import { isConfigured, listProfiles, saveProfile } from "@/lib/server/storage";

/** Lista pública de perfiles: solo id y nombre. */
export async function GET() {
  await connection();
  if (!isConfigured()) return error("La nube no está configurada", 503);
  const profiles = await listProfiles();
  return json(profiles.map((p) => ({ id: p.id, name: p.name })));
}

/** Crea un perfil con nombre y PIN, sube los datos iniciales y abre la sesión. */
export async function POST(req: NextRequest) {
  if (!isConfigured()) return error("La nube no está configurada", 503);
  const body = await readBody<{ name: string; pin: string; data: unknown }>(req);
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
  if (!name) return error("Escribe tu nombre", 400);
  if (!isValidPin(body.pin)) return error("El PIN debe tener 4 dígitos", 400);

  const existing = await listProfiles();
  if (existing.some((p) => p.name.toLocaleLowerCase("es") === name.toLocaleLowerCase("es"))) {
    return error("Ya existe un perfil con ese nombre", 409);
  }

  const profile = {
    id: crypto.randomUUID(),
    name,
    pinHash: hashPin(body.pin),
    failedAttempts: 0,
    lockedUntil: null,
    data: body.data ?? {},
    updatedAt: new Date().toISOString(),
  };
  await saveProfile(profile);

  const res = NextResponse.json({ profile: { id: profile.id, name }, data: profile.data, updatedAt: profile.updatedAt });
  await setSession(res, profile.id);
  return res;
}
