/**
 * STREAMING + LEMMA-ONLY VERSION
 * - Streams JSONL line-by-line (no RAM explosions)
 * - Only downloads if not already present
 * - Merges EN + FR dictionaries on the fly
 * - Filters out inflected-only forms (keeps lemmas like "pirater", drops "piratassions")
 * - Generates chunks + manifest.json
 *
 * Run:
 *   npx ts-node --project tsconfig.scripts.json scripts/fetch_words.ts
 */

import fs from "fs";
import path from "path";
import https from "https";
import readline from "readline";

const OUTPUT_DIR = path.join(process.cwd(), "public", "data");
const CHUNK_SIZE = 250;

const URL_EN =
  "https://kaikki.org/dictionary/French/kaikki.org-dictionary-French.jsonl";

const URL_FR =
  "https://kaikki.org/frwiktionary/Fran%C3%A7ais/kaikki.org-dictionary-Fran%C3%A7ais.jsonl";

const FILE_EN = "french_en.jsonl";
const FILE_FR = "french_fr.jsonl";

// -----------------------------
// Download only if missing
// -----------------------------
async function downloadIfMissing(url: string, outfile: string) {
  if (fs.existsSync(outfile)) {
    console.log("Found existing:", outfile, "→ skipping download");
    return;
  }

  console.log("Downloading:", url);

  return new Promise<void>((resolve, reject) => {
    const file = fs.createWriteStream(outfile);

    https
      .get(
        url,
        {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; FreasyBot/1.0)",
          },
        },
        (res) => {
          if (res.statusCode !== 200) {
            reject(new Error("Failed: " + res.statusCode));
            return;
          }
          res.pipe(file);
          file.on("finish", () => file.close(() => resolve()));
        }
      )
      .on("error", reject);
  });
}

// -----------------------------
// Streaming JSONL reader
// -----------------------------
async function streamJsonl(
  filepath: string,
  onEntry: (obj: any) => void | Promise<void>
) {
  console.log("Streaming:", filepath);

  const fileStream = fs.createReadStream(filepath, { encoding: "utf8" });
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const obj = JSON.parse(trimmed);
      await onEntry(obj);
    } catch {
      // skip malformed
    }
  }
}

// -----------------------------
// Lemma detection helpers
// -----------------------------
function isVerbLemma(entry: any): boolean {
  if (entry?.pos !== "verb") return true; // only strictly filter verbs

  const forms = Array.isArray(entry.forms) ? entry.forms : [];
  // Lemma entries typically contain an infinitive in forms[]
  return forms.some(
    (f: any) => Array.isArray(f?.tags) && f.tags.includes("infinitive")
  );
}

// -----------------------------
// Normalizers
// -----------------------------
function normalizeEN(entry: any, id: number) {
  // Drop inflected-only verb entries
  if (!isVerbLemma(entry)) return null;

  const senses = (entry.senses || [])
    .map((s: any) => {
      // English definition/gloss
      const def =
        s.gloss ||
        (Array.isArray(s.glosses) && typeof s.glosses[0] === "string"
          ? s.glosses[0]
          : null);
      if (!def) return null;

      // Example (try to extract French example text when present)
      let example: string | null = null;
      if (Array.isArray(s.examples) && s.examples.length > 0) {
        const e0 = s.examples[0];
        if (typeof e0 === "string") example = e0;
        else if (e0 && typeof e0 === "object")
          example = e0.text || e0.example || null;
      } else if (typeof s.example === "string") {
        example = s.example;
      }

      // Treat glosses as translations (most reliable field you have everywhere)
      const translations =
        Array.isArray(s.glosses) &&
        s.glosses.length > 0 &&
        s.glosses.every((g: any) => typeof g === "string")
          ? s.glosses
          : [def];

      return { def, example, translations };
    })
    .filter(Boolean);

  if (senses.length === 0) return null;

  return {
    id,
    lemma: entry.word,
    pos: Array.isArray(entry.pos) ? entry.pos : entry.pos ? [entry.pos] : [],
    senses,
    syn: entry.synonyms?.map((x: any) => x.word).filter(Boolean) || [],
    ant: entry.antonyms?.map((x: any) => x.word).filter(Boolean) || [],

    // optional FR fields (merged later)
    frDefs: undefined,
    frExamples: undefined,
    frTranslations: undefined,
  };
}

function normalizeFR(entry: any) {
  // Drop inflected-only verb entries
  if (!isVerbLemma(entry)) return null;

  const frDefs: string[] = [];
  const frExamples: string[] = [];
  const frTranslations: string[] = [];

  for (const s of entry.senses || []) {
    if (typeof s.gloss === "string") frDefs.push(s.gloss);

    if (Array.isArray(s.glosses)) {
      for (const g of s.glosses) if (typeof g === "string") frDefs.push(g);
    }

    if (Array.isArray(s.examples)) {
      for (const ex of s.examples) {
        if (typeof ex === "string") frExamples.push(ex);
        else if (ex && typeof ex === "object") {
          if (typeof ex.text === "string") frExamples.push(ex.text);
          else if (typeof ex.example === "string") frExamples.push(ex.example);
        }
      }
    }

    // Attempt to pick out EN translations if present in FR dataset (rare/inconsistent)
    if (Array.isArray(s.translations)) {
      for (const t of s.translations) {
        if (typeof t === "string") {
          frTranslations.push(t);
        } else if (t && typeof t === "object" && typeof t.word === "string") {
          const lang = String(t.lang || "").toLowerCase();
          const code = String(t.code || t.lang_code || "").toLowerCase();
          if (code === "en" || lang === "english" || lang === "anglais") {
            frTranslations.push(t.word);
          }
        }
      }
    }
  }

  return {
    lemma: entry.word,
    frDefs: frDefs.length ? frDefs : undefined,
    frExamples: frExamples.length ? frExamples : undefined,
    frTranslations: frTranslations.length ? frTranslations : undefined,
  };
}

// -----------------------------
// MAIN
// -----------------------------
async function run() {
  const chunksDir = path.join(OUTPUT_DIR, "chunks");
  fs.mkdirSync(chunksDir, { recursive: true });

  await downloadIfMissing(URL_EN, FILE_EN);
  await downloadIfMissing(URL_FR, FILE_FR);

  const map = new Map<string, any>();
  let enCounter = 0;

  // 1) Stream EN dictionary
  await streamJsonl(FILE_EN, (obj) => {
    const norm = normalizeEN(obj, enCounter);
    if (!norm) return;
    enCounter++;
    map.set(norm.lemma, norm);
  });

  // 2) Stream FR dictionary, merge on the fly
  await streamJsonl(FILE_FR, (obj) => {
    const fr = normalizeFR(obj);
    if (!fr) return;

    const ex = map.get(fr.lemma);

    if (ex) {
      if (fr.frDefs) ex.frDefs = fr.frDefs;
      if (fr.frExamples) ex.frExamples = fr.frExamples;
      if (fr.frTranslations) ex.frTranslations = fr.frTranslations;
    } else {
      // IMPORTANT: skip FR-only entries.
      // We only keep words that exist in the EN dump so we always have English meaning.
      return;
    }
  });

  // 3) Final list + assign IDs
  const merged = Array.from(map.values());
  merged.forEach((w, i) => (w.id = i));

  // 4) Chunk + manifest
  const files: string[] = [];
  const total = merged.length;

  for (let i = 0; i < total; i += CHUNK_SIZE) {
    const chunk = merged.slice(i, i + CHUNK_SIZE);
    const name = `${String(i / CHUNK_SIZE).padStart(3, "0")}.json`;
    fs.writeFileSync(path.join(chunksDir, name), JSON.stringify(chunk, null, 2));
    files.push(name);
  }

  fs.writeFileSync(
    path.join(OUTPUT_DIR, "manifest.json"),
    JSON.stringify({ total, chunkSize: CHUNK_SIZE, files }, null, 2)
  );

  console.log("Done. Entries:", total, "Chunks generated:", files.length);
}

run().catch(console.error);
