import { getCursor, setCursor } from "@/lib/storage";

function hash32(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function todaySeed(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function pickIndices(total: number, count: number, seedStr: string) {
  const seed = hash32(seedStr) || 1;
  const out: number[] = [];
  let x = seed;
  function next() {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return x >>> 0;
  }
  const used = new Set<number>();
  while (out.length < Math.min(count, total)) {
    const idx = next() % total;
    if (!used.has(idx)) {
      used.add(idx);
      out.push(idx);
    }
  }
  return out;
}

export function windowFromCursor(total: number, count: number) {
  const c = getCursor();
  const out: number[] = [];
  for (let i = 0; i < Math.min(count, total); i++) out.push((c + i) % total);
  return out;
}

export function advanceCursor(total: number, step: number) {
  const c = getCursor();
  setCursor(((c + step) % total + total) % total);
}
