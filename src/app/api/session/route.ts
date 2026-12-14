import { connection, type NextRequest } from "next/server";
import { sessionProfileId } from "@/lib/server/auth";
import { json } from "@/lib/server/http";
import { getProfile, isConfigured } from "@/lib/server/storage";

/** Indica si la nube está configurada y qué perfil tiene la sesión abierta. */
export async function GET(req: NextRequest) {
  await connection();
  if (!isConfigured()) return json({ configured: false, profile: null });
  const id = await sessionProfileId(req);
  const p = id ? await getProfile(id) : null;
  return json({ configured: true, profile: p ? { id: p.id, name: p.name } : null });
}
