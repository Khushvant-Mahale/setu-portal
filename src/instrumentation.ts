type StorageLike = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  clear: () => void;
  key: (index: number) => string | null;
  readonly length: number;
};

function createInMemoryStorage(): StorageLike {
  const store = new Map<string, string>();

  return {
    get length() {
      return store.size;
    },
    getItem(key) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key, value) {
      store.set(key, value);
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    key(index) {
      const keys = [...store.keys()];
      return keys[index] ?? null;
    },
  };
}

export function register() {
  const runtimeStorage = (globalThis as { localStorage?: unknown }).localStorage;

  if (runtimeStorage && typeof runtimeStorage === 'object' && typeof (runtimeStorage as { getItem?: unknown }).getItem !== 'function') {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createInMemoryStorage(),
      writable: true,
      configurable: true,
    });
  }
}
