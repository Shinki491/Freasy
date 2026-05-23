export type Sense = {
  def: string;
  example?: string | null;
  translations?: string[];
};

export type WordEntry = {
  id: number;
  lemma: string;
  pos?: string[];

  // Original EN-sourced senses (from English Wiktionary via French dict)
  senses: Sense[];

  // NEW: French-sourced data (from frwiktionary dump)
  frDefs?: string[];         // French definitions
  frExamples?: string[];     // French example sentences
  frTranslations?: string[]; // Translations present in frwiktionary data

  syn?: string[];
  ant?: string[];
};

export type Manifest = {
  total: number;
  chunkSize: number;
  files: string[];
};
