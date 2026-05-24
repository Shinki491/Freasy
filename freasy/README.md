# Freasy — French Daily Words

![Next.js](https://img.shields.io/badge/Next.js-black?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38bdf8?logo=tailwind-css&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white)

Freasy is a lightweight French vocabulary web app that delivers a curated set of daily French words with English meanings, translations, and examples.

The project was built to create a more useful and readable alternative to random dictionary browsing by preprocessing large Wiktionary datasets into a clean, fast-loading vocabulary experience.

---

## Features

- Daily French vocabulary cards
- Stable daily selection system
- Previous-day browsing
- Flippable word cards
- English translations and meanings
- French definitions and example sentences
- Known-word tracking using localStorage
- Static chunked dataset for fast loading
- Lemma-based filtering to avoid conjugated-only forms
- Responsive card-based UI

---

## Tech Stack

**Frontend:** Next.js, React, TypeScript, Tailwind CSS

**Data Processing:** Node.js, TypeScript, streaming JSONL parsing with readline

**Data Source:** Wiktionary / Wiktextract datasets from [kaikki.org](https://kaikki.org)

---

## How It Works

The application does not query an external API at runtime.

Instead, a preprocessing pipeline downloads large French Wiktionary datasets, extracts useful vocabulary data, merges English and French entries, filters invalid or low-quality entries, and generates static JSON chunk files.

At runtime:
1. The app loads a manifest file
2. Random daily indices are generated deterministically from the current date
3. Required chunk files are loaded
4. Word cards are rendered from the static dataset

This makes the app fast, lightweight, API-independent, and fully static after generation.

---

## Vocabulary Processing Pipeline

The preprocessing script:

1. Downloads French Wiktionary JSONL datasets
2. Streams entries line-by-line
3. Filters invalid or inflected-only forms
4. Merges entries by lemma
5. Extracts English meanings, translations, French definitions, examples, synonyms, and antonyms
6. Generates chunked JSON files
7. Creates a manifest for runtime loading

---

## Project Structure

```
components/
  WordCard.tsx

lib/
  select.ts
  storage.ts

pages/
  _app.tsx
  _document.tsx
  index.tsx

public/
  data/
    chunks/
    manifest.json

scripts/
  fetch_words.ts

styles/
  globals.css

utils/
  types.ts
```

---

## Running Locally

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Regenerating the Dataset

Remove old generated chunks:

**Windows PowerShell:**
```powershell
Remove-Item -Recurse -Force public\data\chunks
New-Item -ItemType Directory -Path public\data\chunks | Out-Null
Remove-Item -Force public\data\manifest.json
```

Run the preprocessing pipeline:

```bash
npx ts-node --project tsconfig.scripts.json scripts/fetch_words.ts
```

---

## Main Challenges Solved

- Processing extremely large JSONL dictionary datasets without exhausting RAM
- Streaming and merging multilingual dictionary sources
- Building deterministic daily vocabulary selection
- Filtering unusable inflected dictionary forms
- Creating fast-loading static chunked datasets
- Combining French definitions with English meanings

---

## Future Improvements

- Frequency-based vocabulary filtering
- Audio pronunciation playback
- Spaced repetition system
- User progress statistics
- Difficulty levels
- Search functionality
- Deployment and authentication
- Better common-word prioritization

---

## License

This project uses Wiktionary-derived data from Wiktextract / [Kaikki.org](https://kaikki.org).

Please review their licensing terms if redistributing generated datasets.
