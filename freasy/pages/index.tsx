import { useEffect, useMemo, useState } from "react";
import WordCard from "@/components/WordCard";
import type { Manifest, WordEntry } from "@/utils/types";
import { pickIndices, todaySeed } from "@/lib/select";
import { getDayIndices, setDayIndices } from "@/lib/storage";

const WORDS_PER_DAY = 5;

// Fetch manifest with no caching (dev-friendly)
async function fetchManifest(): Promise<Manifest> {
  const res = await fetch("/data/manifest.json", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load manifest");
  return res.json();
}

// Fetch chunk with no caching (dev-friendly)
async function fetchChunk(file: string): Promise<WordEntry[]> {
  const res = await fetch(`/data/chunks/${file}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load chunk " + file);
  return res.json();
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, delta: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + delta);
  return x;
}

function isAfter(a: Date, b: Date) {
  return a.getTime() > b.getTime();
}

export default function HomePage() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [entries, setEntries] = useState<Record<number, WordEntry>>({});
  const [error, setError] = useState<string | null>(null);

  // Day browsing
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    startOfDay(new Date())
  );
  const today = useMemo(() => startOfDay(new Date()), []);

  // Load manifest once
  useEffect(() => {
    fetchManifest()
      .then(setManifest)
      .catch((e) => setError(String(e)));
  }, []);

  // Build indices for the selected day:
  // - if already saved in localStorage, reuse them
  // - else compute deterministically from date seed, then save
  const selectedSeed = useMemo(() => todaySeed(selectedDate), [selectedDate]);

  const targetIndices = useMemo(() => {
    if (!manifest || manifest.total <= 0) return [];

    const saved = getDayIndices(selectedSeed);
    if (saved && saved.length > 0) {
      // Keep only valid indices if manifest changed
      return saved.filter((i) => i >= 0 && i < manifest.total).slice(0, WORDS_PER_DAY);
    }

    const computed = pickIndices(manifest.total, WORDS_PER_DAY, selectedSeed);
    setDayIndices(selectedSeed, computed);
    return computed;
  }, [manifest, selectedSeed]);

  // Which chunks are needed for these indices?
  const neededChunks = useMemo(() => {
    if (!manifest) return [];

    const set = new Set<string>();
    const size = manifest.chunkSize;

    for (const idx of targetIndices) {
      if (idx < 0 || idx >= manifest.total) continue;
      const chunkIdx = Math.floor(idx / size);
      const file = manifest.files[chunkIdx];
      if (file) set.add(file);
    }

    return [...set];
  }, [manifest, targetIndices]);

  // Load the needed chunks, merge into entries map
  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!manifest || neededChunks.length === 0) return;

      try {
        const chunkLists = await Promise.all(neededChunks.map(fetchChunk));
        if (cancelled) return;

        const map = { ...entries };

        chunkLists.forEach((chunk) => {
          chunk.forEach((w) => {
            // safe guard: some FR-only entries might have odd shapes
            if (w && typeof w.id === "number") map[w.id] = w;
          });
        });

        setEntries(map);
      } catch (e: any) {
        if (!cancelled) setError(String(e));
      }
    }

    load();
    return () => {
      cancelled = true;
    };
    // NOTE: intentionally not depending on `entries` to avoid re-fetch loops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manifest, neededChunks]);

  if (error) return <div className="text-red-700">{error}</div>;
  if (!manifest) return <div>Loading manifest…</div>;

  const words = targetIndices
    .map((i) => entries[i])
    .filter(Boolean) as WordEntry[];

  const canGoNext = !isAfter(addDays(selectedDate, 1), today); // allow up to today
  const onPrevDay = () => setSelectedDate((d) => addDays(d, -1));
  const onNextDay = () => {
    if (canGoNext) setSelectedDate((d) => addDays(d, 1));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Daily words</h1>
          <div className="text-sm text-gray-500">
            {selectedSeed}
            {selectedSeed === todaySeed(today) ? " (today)" : ""}
          </div>
        </div>

        <div className="flex gap-2">
          <button
            className="text-sm px-3 py-1 rounded border bg-white"
            onClick={onPrevDay}
            title="Previous day"
          >
            ← Previous
          </button>
          <button
            className={`text-sm px-3 py-1 rounded border ${
              canGoNext ? "bg-white" : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }`}
            onClick={onNextDay}
            disabled={!canGoNext}
            title="Next day (up to today)"
          >
            Next →
          </button>
        </div>
      </div>

      {words.length === 0 ? (
        <div className="text-sm text-gray-500">Loading words…</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {words.map((w) => (
            <WordCard key={`${selectedSeed}:${w.id}`} entry={w} />
          ))}
        </div>
      )}
    </div>
  );
}