import "server-only";
import { BlobNotFoundError, get, list, put } from "@vercel/blob";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/**
 * Almacenamiento en Vercel Blob (privado). Un archivo JSON por perfil:
 * profiles/<id>.json → { id, name, pinHash, failedAttempts, lockedUntil, data, updatedAt }
 */

export type Profile = {
  id: string;
  name: string;
  pinHash: string;
  failedAttempts: number;
  lockedUntil: string | null;
  data: unknown;
  updatedAt: string;
};

const PREFIX = "profiles/";
const path = (id: string) => `${PREFIX}${id}.json`;

/** Solo para desarrollo local: guarda en una carpeta en vez de Vercel Blob. */
const LOCAL_DIR = process.env.NODE_ENV !== "production" ? process.env.BLOB_LOCAL_DIR : undefined;

export function isConfigured(): boolean {
  return !!(LOCAL_DIR || process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

async function readJson<T>(pathname: string): Promise<T | null> {
  if (LOCAL_DIR) {
    try {
      return JSON.parse(await readFile(join(LOCAL_DIR, pathname), "utf8")) as T;
    } catch {
      return null;
    }
  }
  try {
    const res = await get(pathname, { access: "private", useCache: false });
    if (!res || res.statusCode !== 200) return null;
    return JSON.parse(await new Response(res.stream).text()) as T;
  } catch (e) {
    if (e instanceof BlobNotFoundError) return null;
    throw e;
  }
}

async function writeJson(pathname: string, value: unknown, overwrite = true) {
  if (LOCAL_DIR) {
    const file = join(LOCAL_DIR, pathname);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(value), { flag: overwrite ? "w" : "wx" });
    return;
  }
  await put(pathname, JSON.stringify(value), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: overwrite,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

export async function getProfile(id: string): Promise<Profile | null> {
  if (!/^[a-f0-9-]{36}$/.test(id)) return null;
  return readJson<Profile>(path(id));
}

export async function saveProfile(p: Profile): Promise<void> {
  await writeJson(path(p.id), p);
}

export async function listProfiles(): Promise<Profile[]> {
  const out: Profile[] = [];
  if (LOCAL_DIR) {
    const files = await readdir(join(LOCAL_DIR, PREFIX)).catch(() => [] as string[]);
    for (const f of files) {
      const r = await readJson<Profile>(PREFIX + f);
      if (r) out.push(r);
    }
    return out.sort((a, b) => a.name.localeCompare(b.name, "es"));
  }
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
    const rows = await Promise.all(page.blobs.map((b) => readJson<Profile>(b.pathname)));
    for (const r of rows) if (r) out.push(r);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out.sort((a, b) => a.name.localeCompare(b.name, "es"));
}

/** Clave para firmar sesiones: SESSION_SECRET o una clave aleatoria guardada en el propio Blob. */
let secret: string | null = null;
export async function sessionSecret(): Promise<string> {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (secret) return secret;
  const stored = await readJson<{ secret: string }>("config/session-secret.json");
  if (stored?.secret) return (secret = stored.secret);
  const fresh = crypto.randomUUID() + crypto.randomUUID();
  try {
    await writeJson("config/session-secret.json", { secret: fresh }, false);
    return (secret = fresh);
  } catch {
    // otra instancia la creó al mismo tiempo
    const again = await readJson<{ secret: string }>("config/session-secret.json");
    if (!again?.secret) throw new Error("No se pudo obtener la clave de sesión");
    return (secret = again.secret);
  }
}
