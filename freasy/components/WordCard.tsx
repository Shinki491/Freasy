"use client";

import { WordEntry } from "@/utils/types";
import { getKnownSet, toggleKnown } from "@/lib/storage";
import { useMemo, useState, useEffect } from "react";

export default function WordCard({ entry }: { entry: WordEntry }) {
  const [knownSet, setKnownSet] = useState<Set<number>>(new Set());
  const [flipped, setFlipped] = useState(false);

  // ✅ Guard: some entries may have missing/empty senses
  const senses = Array.isArray(entry.senses) ? entry.senses : [];
  const primarySense = senses[0];

  // ✅ Combine "translations" safely (supports your extra optional fields if they exist)
  const translations = useMemo(() => {
    const fr = Array.isArray((entry as any).frTranslations) ? (entry as any).frTranslations : [];
    const en = Array.isArray(primarySense?.translations) ? primarySense!.translations! : [];
    const combined = [...fr, ...en].filter((x) => typeof x === "string" && x.trim().length > 0);
    return Array.from(new Set(combined));
  }, [primarySense?.translations, (entry as any).frTranslations]);

  useEffect(() => {
    setKnownSet(getKnownSet());
  }, []);

  const isKnown = useMemo(() => knownSet.has(entry.id), [knownSet, entry.id]);

  function onToggleKnown() {
    const updated = toggleKnown(entry.id);
    setKnownSet(new Set(updated));
  }

  const frDefs = Array.isArray((entry as any).frDefs) ? (entry as any).frDefs : [];
  const frExamples = Array.isArray((entry as any).frExamples) ? (entry as any).frExamples : [];

  return (
    <div
      className="relative w-full h-64 cursor-pointer"
      onClick={() => setFlipped(!flipped)}
    >
      <div
        className={`
          absolute inset-0 transition-transform duration-500 transform
          ${flipped ? "rotate-y-180" : ""}
          preserve-3d
        `}
      >
        {/* FRONT — FRENCH SIDE */}
        <div className="absolute inset-0 p-6 bg-white rounded-2xl border shadow-sm backface-hidden flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold capitalize text-gray-900">
              {entry.lemma}
            </h3>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleKnown();
              }}
              className={`px-3 py-1 text-sm rounded-lg border transition ${
                isKnown
                  ? "bg-green-600 text-white border-transparent"
                  : "bg-gray-100 text-gray-800 border-gray-300"
              }`}
            >
              {isKnown ? "✓ Known" : "Mark known"}
            </button>
          </div>

          {entry.pos?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {entry.pos.map((p) => (
                <span
                  key={p}
                  className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium"
                >
                  {p}
                </span>
              ))}
            </div>
          )}

          {/* Prefer French definitions if present, otherwise show first sense def */}
          {frDefs.length > 0 ? (
            <div className="text-gray-700 text-lg mt-2">{frDefs[0]}</div>
          ) : primarySense ? (
            <div className="text-gray-700 text-lg mt-2">{primarySense.def}</div>
          ) : (
            <div className="text-gray-500 text-sm mt-2">
              No definition available for this entry.
            </div>
          )}

          <div className="text-sm text-gray-500 mt-auto">Tap to flip →</div>
        </div>

        {/* BACK — translations + examples */}
        <div
          className="
            absolute inset-0 p-6 bg-gray-900 text-white rounded-2xl border shadow-md 
            rotate-y-180 backface-hidden flex flex-col gap-3
          "
        >
          <h3 className="text-xl font-bold">Meaning & translations</h3>

          {translations.length > 0 ? (
            <div className="text-sm font-semibold text-gray-100">
              {translations.join(", ")}
            </div>
          ) : (
            <div className="text-gray-400 text-sm">No translations found</div>
          )}

          <div className="mt-3 text-sm">
            <h4 className="font-semibold mb-1 text-gray-200">Examples</h4>

            {/* Prefer FR examples, else examples from senses */}
            {frExamples.length > 0 ? (
              frExamples.slice(0, 3).map((ex: string, i: number) => (
                <div key={i} className="italic text-gray-300 mb-1">
                  “{ex}”
                </div>
              ))
            ) : (
              senses
                .filter((s) => s?.example)
                .slice(0, 3)
                .map((s, i) => (
                  <div key={i} className="italic text-gray-300 mb-1">
                    “{s.example}”
                  </div>
                ))
            )}

            {frExamples.length === 0 && senses.filter((s) => s?.example).length === 0 && (
              <div className="text-gray-400 text-sm">No examples available</div>
            )}
          </div>

          <div className="text-xs text-gray-500 mt-auto">← Tap to flip back</div>
        </div>
      </div>
    </div>
  );
}
