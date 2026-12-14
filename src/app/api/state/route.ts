import { connection, type NextRequest } from "next/server";
import { sessionProfileId } from "@/lib/server/auth";
import { error, json } from "@/lib/server/http";
import { getProfile, isConfigured, saveProfile } from "@/lib/server/storage";

const MAX_BYTES = 2_000_000;

async function current(req: NextRequest) {
  if (!isConfigured()) return null;
  const id = await sessionProfileId(req);
  return id ? getProfile(id) : null;
}

/** Datos del perfil con sesión abierta. */
export async function GET(req: NextRequest) {
  await connection();
  const p = await current(req);
  if (!p) return error("Sin sesión", 401);
  return json({ data: p.data, updatedAt: p.updatedAt });
}

/** Guarda los datos del perfil con sesión abierta. */
export async function PUT(req: NextRequest) {
  const p = await current(req);
  if (!p) return error("Sin sesión", 401);
  const text = await req.text();
  if (text.length > MAX_BYTES) return error("Datos demasiado grandes", 413);
  let body: { data?: unknown } = {};
  try {
    body = JSON.parse(text);
  } catch {
    return error("JSON inválido", 400);
  }
  if (!body.data || typeof body.data !== "object") return error("Faltan los datos", 400);
  const updatedAt = new Date().toISOString();
  await saveProfile({ ...p, data: body.data, updatedAt });
  return json({ updatedAt });
}
