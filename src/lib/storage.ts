import { getCloudflareEnv } from "./env";
import type { Domain, StoreData } from "./types";

function getKvStoreKey(domain: Domain): string {
  return domain === "hardware" ? "store:hw:v2" : "store:v2";
}

function getLocalStoreFilename(domain: Domain): string {
  return domain === "hardware" ? "store-hardware.json" : "store.json";
}

interface KvNamespaceLike {
  get(key: string, type: "json"): Promise<unknown>;
  get(key: string, type: "text"): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

const SYNC_LOCK_TTL_MS = 15 * 60 * 1000;

const DEFAULT_STORE: StoreData = {
  lastSyncedAt: null,
  updates: [],
  snapshots: {},
  syncLogs: [],
};

function normalizeStore(parsed: Partial<StoreData> | null | undefined): StoreData {
  if (!parsed || typeof parsed !== "object") {
    return { ...DEFAULT_STORE, snapshots: {}, updates: [], syncLogs: [] };
  }
  return {
    lastSyncedAt: parsed.lastSyncedAt ?? null,
    updates: Array.isArray(parsed.updates) ? parsed.updates : [],
    snapshots:
      parsed.snapshots && typeof parsed.snapshots === "object" ? parsed.snapshots : {},
    syncLogs: Array.isArray(parsed.syncLogs) ? parsed.syncLogs : [],
  };
}

async function getKvBinding(): Promise<KvNamespaceLike | null> {
  const cfEnv = await getCloudflareEnv();
  const kv = cfEnv?.INTELLIGENCE_KV as KvNamespaceLike | undefined;
  if (kv && typeof kv.get === "function" && typeof kv.put === "function") {
    return kv;
  }
  return null;
}

export async function readStore(domain: Domain = "ai"): Promise<StoreData> {
  const kv = await getKvBinding();
  if (kv) {
    const parsed = (await kv.get(getKvStoreKey(domain), "json")) as Partial<StoreData> | null;
    return normalizeStore(parsed);
  }

  const [{ readFile }, path] = await Promise.all([
    import("node:fs/promises"),
    import("node:path"),
  ]);
  const storePath = path.join(process.cwd(), "data", getLocalStoreFilename(domain));
  try {
    const raw = await readFile(storePath, "utf-8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return normalizeStore(parsed);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return { ...DEFAULT_STORE, snapshots: {}, updates: [], syncLogs: [] };
    }
    throw err;
  }
}

export async function writeStore(data: StoreData, domain: Domain = "ai"): Promise<void> {
  const kv = await getKvBinding();
  if (kv) {
    await kv.put(getKvStoreKey(domain), JSON.stringify(data));
    return;
  }

  const [{ mkdir, rename, writeFile }, path] = await Promise.all([
    import("node:fs/promises"),
    import("node:path"),
  ]);
  const dataDir = path.join(process.cwd(), "data");
  const storePath = path.join(dataDir, getLocalStoreFilename(domain));
  await mkdir(dataDir, { recursive: true });
  const tempPath = `${storePath}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tempPath, JSON.stringify(data, null, 2), "utf-8");
  await rename(tempPath, storePath);
}

/**
 * Best-effort cross-instance sync guard.
 *
 * KV `get` + `put` is not atomic, so this narrows the window in which a cron
 * run and a manual `npm run sync` can both read-modify-write the same store.
 * The TTL ensures a crashed run cannot wedge the lock forever.
 */
export async function acquireSyncLock(
  domain: Domain = "ai",
  ttlMs = SYNC_LOCK_TTL_MS
): Promise<boolean> {
  const kv = await getKvBinding();
  if (!kv) return true;

  const key = `sync:lock:${domain}`;
  const existing = await kv.get(key, "text");
  if (existing) return false;

  await kv.put(key, new Date().toISOString(), {
    expirationTtl: Math.max(60, Math.ceil(ttlMs / 1000)),
  });
  return true;
}

export async function releaseSyncLock(domain: Domain = "ai"): Promise<void> {
  const kv = await getKvBinding();
  if (!kv) return;
  await kv.delete(`sync:lock:${domain}`);
}
