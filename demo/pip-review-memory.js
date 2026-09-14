// Runs before the game bundle in the generated review page. All storage is local
// to this iframe lifetime, including migrations and the last-selected file key.
(() => {
  const values = new Map();
  const memory = {
    get length() { return values.size; },
    key(i) { return [...values.keys()][i] ?? null; },
    getItem(k) { return values.get(String(k)) ?? null; },
    setItem(k, v) { values.set(String(k), String(v)); },
    removeItem(k) { values.delete(String(k)); },
    clear() { values.clear(); },
  };
  Object.defineProperty(window, 'localStorage', { value: memory, configurable: false });
  window.__PIP_MEMORY_ONLY = true;
})();
