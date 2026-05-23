const LS_PREFIX = "fdw:";
const KNOWN_KEY = `${LS_PREFIX}known`;
const CURSOR_KEY = `${LS_PREFIX}cursor`;

// NEW: store the chosen indices for each day seed (YYYY-MM-DD)
const DAY_KEY_PREFIX = `${LS_PREFIX}day:`;

// --------------------
// Known words
// --------------------
export function getKnownSet(): Set<number> {
  try {
    const raw =
      typeof window !== "undefined" ? localStorage.getItem(KNOWN_KEY) : null;
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as number[];
    return new Set(arr);
  } catch {
    return new Set();
  }
}

export function saveKnownSet(set: Set<number>) {
  try {
    if (typeof window !== "undefined") {
      localStorage.setItem(KNOWN_KEY, JSON.stringify([...set]));
    }
  } catch {}
}

export function toggleKnown(id: number) {
  const set = getKnownSet();
  if (set.has(id)) set.delete(id);
  else set.add(id);
  saveKnownSet(set);
  return set;
}

// --------------------
// Cursor (legacy; not used by daily browsing anymore, but kept harmlessly)
// --------------------
export function getCursor(): number {
  try {
    if (typeof window === "undefined") return 0;
    const v = localStorage.getItem(CURSOR_KEY);
    return v ? parseInt(v, 10) : 0;
  } catch {
    return 0;
  }
}

export function setCursor(v: number) {
  try {
    if (typeof window !== "undefined") {
      localStorage.setItem(CURSOR_KEY, String(v));
    }
  } catch {}
}

// --------------------
// Daily history
// --------------------
function dayKey(seed: string) {
  return `${DAY_KEY_PREFIX}${seed}`;
}

/**
 * Returns stored indices for a day seed (YYYY-MM-DD), or null if none.
 */
export function getDayIndices(seed: string): number[] | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem(dayKey(seed));
    if (!raw) return null;
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return null;
    const nums = arr
      .map((x) => (typeof x === "number" ? x : Number(x)))
      .filter((n) => Number.isFinite(n)) as number[];
    return nums.length ? nums : null;
  } catch {
    return null;
  }
}

/**
 * Stores indices for a day seed (YYYY-MM-DD).
 */
export function setDayIndices(seed: string, indices: number[]) {
  try {
    if (typeof window === "undefined") return;
    const clean = (Array.isArray(indices) ? indices : [])
      .filter((n) => typeof n === "number" && Number.isFinite(n))
      .slice(0, 50); // safety cap
    localStorage.setItem(dayKey(seed), JSON.stringify(clean));
  } catch {}
}