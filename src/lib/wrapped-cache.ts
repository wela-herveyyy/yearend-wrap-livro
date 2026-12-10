import type { WrappedReport } from "@/lib/wrapped-types";

interface CacheEntry {
  report: WrappedReport;
  expiresAt: number;
}

const TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ENTRIES = 50;

const globalForCache = globalThis as unknown as {
  __livroWrappedCache?: Map<string, CacheEntry>;
};

const cache =
  globalForCache.__livroWrappedCache ??
  (globalForCache.__livroWrappedCache = new Map<string, CacheEntry>());

function keyFor(userEmail: string, year: number): string {
  return `${userEmail.trim().toLowerCase()}:${year}`;
}

export function getCachedWrapped(
  userEmail: string,
  year: number
): WrappedReport | null {
  const key = keyFor(userEmail, year);
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.report;
}

export function setCachedWrapped(
  userEmail: string,
  year: number,
  report: WrappedReport
): void {
  if (cache.size >= MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(keyFor(userEmail, year), {
    report,
    expiresAt: Date.now() + TTL_MS,
  });
}

export function clearCachedWrapped(userEmail: string): void {
  const prefix = `${userEmail.trim().toLowerCase()}:`;
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) {
      cache.delete(key);
    }
  }
}
