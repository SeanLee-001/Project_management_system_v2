type CacheEntry<T> = {
  data: T;
  timestamp: number;
  ttl?: number;
};

class MemoryCache {
  private store = new Map<string, CacheEntry<any>>();
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  private defaultTTL = 30000;

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > (entry.ttl ?? this.defaultTTL)) {
      this.store.delete(key);
      return null;
    }
    return entry.data as T;
  }

  set<T>(key: string, data: T, ttl?: number): void {
    const oldTimer = this.timers.get(key);
    if (oldTimer) clearTimeout(oldTimer);
    this.store.set(key, { data, timestamp: Date.now(), ttl });
    if (ttl) {
      this.timers.set(key, setTimeout(() => {
        this.store.delete(key);
        this.timers.delete(key);
      }, ttl));
    }
  }

  invalidate(pattern?: string): void {
    if (!pattern) {
      for (const timer of this.timers.values()) clearTimeout(timer);
      this.timers.clear();
      this.store.clear();
      return;
    }
    for (const [key, timer] of this.timers.entries()) {
      if (key.includes(pattern)) {
        clearTimeout(timer);
        this.timers.delete(key);
      }
    }
    for (const key of this.store.keys()) {
      if (key.includes(pattern)) {
        this.store.delete(key);
      }
    }
  }

  keys(): string[] {
    return Array.from(this.store.keys());
  }

  size(): number {
    return this.store.size;
  }
}

const globalCache = new MemoryCache();

export function getCached<T>(key: string): T | null {
  return globalCache.get<T>(key);
}

export function setCache<T>(key: string, data: T, ttl?: number): void {
  globalCache.set(key, data, ttl);
}

export function invalidateCache(pattern?: string): void {
  globalCache.invalidate(pattern);
}

export function cacheStats(): { size: number; keys: string[] } {
  return { size: globalCache.size(), keys: globalCache.keys() };
}
