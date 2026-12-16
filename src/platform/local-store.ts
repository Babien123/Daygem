import "./migrate-storage";
/**
 * A tiny localStorage-backed store with subscribe/getSnapshot, for useSyncExternalStore.
 * Everything in it stays on this device until accounts arrive.
 */
export function createLocalStore<T>(key: string, initial: () => T, migrate?: (raw: unknown) => T) {
  const listeners = new Set<() => void>();
  let cache: T | null = null;
  const fallback = initial();

  function read(): T {
    if (cache) return cache;
    if (typeof window === "undefined") return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      cache = raw ? (migrate ? migrate(JSON.parse(raw)) : (JSON.parse(raw) as T)) : initial();
    } catch {
      cache = initial();
    }
    return cache!;
  }

  function write(next: T) {
    cache = next;
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* storage full or disabled: keep in memory for this session */
    }
    listeners.forEach((l) => l());
  }

  return {
    key,
    get: read,
    set: write,
    update(fn: (prev: T) => T) {
      write(fn(read()));
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) {
          cache = null;
          listener();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    getServerSnapshot: () => fallback,
    /** For tests. */
    reset() {
      cache = null;
    },
  };
}
