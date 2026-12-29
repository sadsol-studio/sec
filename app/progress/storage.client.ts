import Dexie, { liveQuery, type Table } from "dexie";
import { reconcileProgress } from "./reconcile";
import { emptyProgress, mergeProgress, progressSchema, readLegacyProgress, type Progress } from "./data";

const legacyKey = "sadsol.sec.progress.v1";
const fallbackKey = "sadsol.sec.progress.v2";
type Record = { key: string; progress: Progress; synced?: Progress; revision?: number };
type SyncState = { progress: Progress; synced: Progress; revision: number };
type Update = (previous: Progress) => Progress;
export type ProgressStorage = {
  mode: "indexeddb" | "localstorage" | "memory";
  read: () => Promise<Progress>;
  update: (apply: Update) => Promise<Progress>;
  subscribe: (listener: (value: Progress) => void) => () => void;
  snapshot?: () => Promise<SyncState>;
  acknowledge?: (expected: SyncState, remote: Progress, revision: number) => Promise<void>;
};

class LearningDatabase extends Dexie {
  records!: Table<Record, Record["key"]>;

  constructor() {
    super("sadsol-sec");
    this.version(1).stores({ records: "key" });
  }
}

let storage: Promise<ProgressStorage> | undefined;
const accountStorage = new Map<string, Promise<ProgressStorage>>();

function readLocal(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function discardLocal(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

function fallbackProgress(): Progress | undefined {
  try {
    const result = progressSchema.safeParse(JSON.parse(readLocal(fallbackKey) ?? "null"));
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
}

async function openIndexedDB(key: string): Promise<ProgressStorage> {
  const database = new LearningDatabase();
  const legacy = key === "guest" ? readLocal(legacyKey) : null;
  const fallback = key === "guest" ? fallbackProgress() : undefined;
  const snapshot = async (): Promise<SyncState> => {
    const record = await database.records.get(key);
    return {
      progress: record ? progressSchema.parse(record.progress) : emptyProgress,
      synced: record?.synced ? progressSchema.parse(record.synced) : emptyProgress,
      revision: record?.revision ?? 0,
    };
  };
  const read = async () => (await snapshot()).progress;

  const update: ProgressStorage["update"] = (apply) => database.transaction("rw", database.records, async () => {
    const record = await snapshot();
    const previous = record.progress;
    const next = apply(previous);
    if (next !== previous) {
      const progress = progressSchema.parse(next);
      await database.records.put({ key, progress, synced: record.synced, revision: record.revision });
      return progress;
    }
    return previous;
  });

  try {
    await database.open();
    if (fallback || legacy !== null) {
      await update((current) => mergeProgress(current, fallback ?? readLegacyProgress(legacy)));
      discardLocal(fallbackKey);
      discardLocal(legacyKey);
    }
  } catch (error) {
    database.close();
    throw error;
  }

  return {
    mode: "indexeddb",
    read,
    update,
    snapshot,
    async acknowledge(expected, remote, revision) {
      await database.transaction("rw", database.records, async () => {
        const current = await snapshot();
        if (current.revision !== expected.revision) return;
        const progress = reconcileProgress(expected.progress, current.progress, remote);
        await database.records.put({ key, progress, synced: remote, revision });
      });
    },
    subscribe(listener) {
      const subscription = liveQuery(read).subscribe({ next: listener, error: () => {} });
      return () => subscription.unsubscribe();
    },
  };
}

function openFallback(): ProgressStorage {
  let mode: ProgressStorage["mode"] = "localstorage";
  let progress = fallbackProgress() ?? readLegacyProgress(readLocal(legacyKey));
  try {
    localStorage.setItem(fallbackKey, JSON.stringify(progress));
    discardLocal(legacyKey);
  } catch {
    mode = "memory";
  }

  const listeners = new Set<(value: Progress) => void>();
  const read = () => mode === "localstorage" ? fallbackProgress() ?? progress : progress;
  return {
    mode,
    async read() { return read(); },
    async update(apply) {
      const next = progressSchema.parse(apply(read()));
      if (mode === "localstorage") localStorage.setItem(fallbackKey, JSON.stringify(next));
      progress = next;
      listeners.forEach((listener) => listener(next));
      return next;
    },
    subscribe(listener) {
      const onStorage = (event: StorageEvent) => {
        if (event.key === fallbackKey) listener(read());
      };
      listeners.add(listener);
      if (mode === "localstorage") window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
  };
}

export function openProgressStorage(accountId: string | null = null) {
  if (accountId === null) {
    storage ??= openIndexedDB("guest").catch(openFallback);
    return storage;
  }
  const existing = accountStorage.get(accountId);
  if (existing) return existing;
  const opened = openIndexedDB(`account:${accountId}`).catch((error: unknown) => {
    accountStorage.delete(accountId);
    throw error;
  });
  accountStorage.set(accountId, opened);
  return opened;
}
