import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type ZazakiTsvDirection = 'en-zza' | 'zza-en' | 'kmr-zza' | 'zza-kmr';

export interface ZazakiTsvRow {
  en: string;
  kmr: string;
  zza: string;
  variety: string;
  county: string;
  orthography: string;
  translator: string;
}

export interface ZazakiTsvAlternative {
  text: string;
  latinPronunciation: string;
  register: string;
  note: string;
}

export interface ZazakiTsvMatch {
  translation: string;
  alternatives: ZazakiTsvAlternative[];
  varieties: string[];
  matchCount: number;
  note: string;
}

interface TsvSource {
  relPath: string;
  distRelPath: string;
  hasKmr: boolean;
}

const TSV_SOURCES: TsvSource[] = [
  {
    relPath: 'public/assets/aistudio/Zazaki__Dimli__d6ab8b87.tsv',
    distRelPath: 'dist/assets/aistudio/Zazaki__Dimli__d6ab8b87.tsv',
    hasKmr: true,
  },
  {
    relPath: 'public/assets/aistudio/_______b4f2b24a.tsv',
    distRelPath: 'dist/assets/aistudio/_______b4f2b24a.tsv',
    hasKmr: false,
  },
];

const STOP_WORDS = new Set([
  // English
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one',
  'our', 'out', 'has', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who',
  'did', 'get', 'may', 'say', 'she', 'use', 'him', 'its', 'that', 'with', 'have', 'this',
  'will', 'your', 'from', 'they', 'been', 'what', 'when', 'make', 'like', 'time', 'just',
  'know', 'take', 'into', 'some', 'them', 'very', 'then', 'than', 'were', 'also', 'would',
  'there', 'their', 'about', 'which', 'could', 'other',
  // Zazaki (folded ASCII form)
  'ke', 'de', 'ra', 're', 'bi', 'no', 'na', 'ne', 'zi', 'ki', 'yo', 'ya', 'ye', 'xo', 'ma',
  'ti', 'to', 'mi', 'ey', 'ci', 'la', 'yan', 'di', 'se', 'ciyo', 'xwu', 'xwi', 'eno', 'ina',
  'ino', 'yew', 'ju', 'be', 'do', 'wa', 'he', 'ha', 'o', 'a', 'e', 'i', 'u',
  // Kurmanji (folded ASCII form)
  'em', 'ez', 'tu', 'ew', 'hun', 'min', 'te', 'wi', 'we', 'me', 'wan', 'ji', 'li', 'bo',
  'ku', 'yen', 'ere', 'bela', 'le', 'va', 'ser', 'pir', 'gelek',
]);

function normalizeKey(input: string): string {
  return input
    .replace(/[\u200B\uFEFF\r]/g, '')
    .replace(/[’‘`]/g, "'")
    .replace(/[“”«»]/g, '"')
    .toLowerCase()
    // Fold Kurdish/Zazaki Latin diacritics in lookup keys only so keyboard variants still match
    .replace(/[ç]/g, 'c')
    .replace(/[ê]/g, 'e')
    .replace(/[î]/g, 'i')
    .replace(/[ô]/g, 'o')
    .replace(/[û]/g, 'u')
    .replace(/[ş]/g, 's')
    .replace(/^[\s"'.,!?;:…\-—()]+|[\s"'.,!?;:…\-—()]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(input: string): string[] {
  const norm = normalizeKey(input);
  if (!norm) return [];
  const rawTokens = norm.split(/[\s.,!?;:…\-—()"/]+/).filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const tok of rawTokens) {
    if (tok.length < 2) continue;
    if (STOP_WORDS.has(tok)) continue;
    if (!seen.has(tok)) {
      seen.add(tok);
      out.push(tok);
    }
  }
  return out;
}

class ZazakiTsvCorpus {
  private rows: ZazakiTsvRow[] = [];
  private enIndex = new Map<string, ZazakiTsvRow[]>();
  private kmrIndex = new Map<string, ZazakiTsvRow[]>();
  private zzaIndex = new Map<string, ZazakiTsvRow[]>();
  private enTokenIndex = new Map<string, number[]>();
  private kmrTokenIndex = new Map<string, number[]>();
  private zzaTokenIndex = new Map<string, number[]>();
  private loaded = false;

  constructor() {
    this.load();
  }

  private resolveTsvPath(source: TsvSource): string | null {
    const candidates = [
      path.resolve(__dirname, '..', source.relPath),
      path.resolve(process.cwd(), source.relPath),
      path.resolve(__dirname, '..', source.distRelPath),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) return candidate;
    }
    return null;
  }

  private addToIndex(index: Map<string, ZazakiTsvRow[]>, key: string, row: ZazakiTsvRow): void {
    if (!key) return;
    const bucket = index.get(key);
    if (bucket) {
      if (!bucket.some((r) => r.zza === row.zza && r.en === row.en && r.kmr === row.kmr)) {
        bucket.push(row);
      }
    } else {
      index.set(key, [row]);
    }
  }

  private addToTokenIndex(index: Map<string, number[]>, text: string, rowIdx: number): void {
    if (!text || text.length > 220) return;
    const tokens = tokenize(text);
    for (const tok of tokens) {
      const list = index.get(tok);
      if (list) {
        if (list.length < 300) list.push(rowIdx);
      } else {
        index.set(tok, [rowIdx]);
      }
    }
  }

  private loadFile(source: TsvSource, seenTriples: Set<string>): void {
    const filePath = this.resolveTsvPath(source);
    if (!filePath) {
      console.warn(`[ZazakiTSV] Corpus file not found at ${source.relPath}`);
      return;
    }

    const raw = fs.readFileSync(filePath, 'utf8');
    const lines = raw.split(/\r?\n/);
    // Skip header line
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const cols = line.split('\t');

      const en = (cols[0] || '').trim();
      const kmr = source.hasKmr ? (cols[1] || '').trim() : '';
      const zza = source.hasKmr ? (cols[2] || '').trim() : (cols[1] || '').trim();
      if (!en || !zza) continue;

      const tripleKey = `${normalizeKey(en)}|${normalizeKey(kmr)}|${normalizeKey(zza)}`;
      if (seenTriples.has(tripleKey)) continue;
      seenTriples.add(tripleKey);

      const offset = source.hasKmr ? 1 : 0;
      const row: ZazakiTsvRow = {
        en,
        kmr,
        zza,
        variety: (cols[2 + offset] || '').trim() || 'Standard',
        county: (cols[3 + offset] || '').trim(),
        orthography: (cols[4 + offset] || '').trim(),
        translator: (cols[5 + offset] || '').trim(),
      };

      const rowIdx = this.rows.length;
      this.rows.push(row);

      this.addToIndex(this.enIndex, normalizeKey(en), row);
      if (kmr) this.addToIndex(this.kmrIndex, normalizeKey(kmr), row);
      this.addToIndex(this.zzaIndex, normalizeKey(zza), row);

      this.addToTokenIndex(this.enTokenIndex, en, rowIdx);
      if (kmr) this.addToTokenIndex(this.kmrTokenIndex, kmr, rowIdx);
      this.addToTokenIndex(this.zzaTokenIndex, zza, rowIdx);
    }
  }

  private load(): void {
    if (this.loaded) return;

    try {
      const seenTriples = new Set<string>();
      for (const source of TSV_SOURCES) {
        this.loadFile(source, seenTriples);
      }
      this.loaded = true;
      console.log(
        `Loaded ${this.rows.length.toLocaleString()} Zazaki TSV parallel sentences (EN: ${this.enIndex.size.toLocaleString()}, KMR: ${this.kmrIndex.size.toLocaleString()}, ZZA: ${this.zzaIndex.size.toLocaleString()}).`
      );
    } catch (err) {
      console.error('[ZazakiTSV] Failed to parse TSV corpus:', err);
      this.loaded = true;
    }
  }

  public getSize(): number {
    return this.rows.length;
  }

  private lookupRows(sentence: string, direction: ZazakiTsvDirection): ZazakiTsvRow[] | undefined {
    const key = normalizeKey(sentence);
    if (!key) return undefined;
    if (direction === 'en-zza') return this.enIndex.get(key);
    if (direction === 'kmr-zza') return this.kmrIndex.get(key);
    if (direction === 'zza-kmr') {
      const hits = this.zzaIndex.get(key);
      if (!hits) return undefined;
      const withKmr = hits.filter((r) => Boolean(r.kmr));
      return withKmr.length > 0 ? withKmr : undefined;
    }
    return this.zzaIndex.get(key);
  }

  private targetFromRow(row: ZazakiTsvRow, direction: ZazakiTsvDirection): string {
    if (direction === 'en-zza' || direction === 'kmr-zza') return row.zza;
    if (direction === 'zza-kmr') return row.kmr;
    return row.en;
  }

  public findExactMatch(text: string, direction: ZazakiTsvDirection): ZazakiTsvMatch | null {
    const trimmed = text.trim();
    if (!trimmed) return null;

    // 1. Direct full-string match
    const directRows = this.lookupRows(trimmed, direction);
    if (directRows && directRows.length > 0) {
      const primary = directRows[0];
      const primaryText = this.targetFromRow(primary, direction);
      if (!primaryText) return null;

      const varieties: string[] = [];
      const alternatives: ZazakiTsvAlternative[] = [];
      const seenAlt = new Set<string>([normalizeKey(primaryText)]);

      for (const r of directRows) {
        if (r.variety && !varieties.includes(r.variety)) varieties.push(r.variety);
        const altText = this.targetFromRow(r, direction);
        const altKey = normalizeKey(altText);
        if (altText && !seenAlt.has(altKey) && alternatives.length < 4) {
          seenAlt.add(altKey);
          alternatives.push({
            text: altText,
            latinPronunciation: direction === 'en-zza' || direction === 'kmr-zza' ? altText : '',
            register: r.variety || 'Standard',
            note: [r.variety, r.county].filter(Boolean).join(' · '),
          });
        }
      }

      const metaLabel = varieties.join(', ');
      return {
        translation: primaryText,
        alternatives,
        varieties,
        matchCount: 1,
        note: metaLabel
          ? `Verified match from Kurdish Language Zazaki corpus (${metaLabel}).`
          : 'Verified match from Kurdish Language Zazaki corpus.',
      };
    }

    // 2. Multi-sentence / multi-line exact match (only if every non-empty sentence matches)
    const lines = trimmed.split(/\r?\n/);
    const outLines: string[] = [];
    const varieties: string[] = [];
    let matchCount = 0;

    for (const line of lines) {
      const lineTrim = line.trim();
      if (!lineTrim) {
        outLines.push('');
        continue;
      }
      const sentences = lineTrim.split(/(?<=[.!?])\s+/).filter(Boolean);
      const translatedSentences: string[] = [];
      for (const sent of sentences) {
        const hitRows = this.lookupRows(sent, direction);
        if (!hitRows || hitRows.length === 0) return null;
        const first = hitRows[0];
        const targetText = this.targetFromRow(first, direction);
        if (!targetText) return null;
        translatedSentences.push(targetText);
        matchCount++;
        if (first.variety && !varieties.includes(first.variety)) varieties.push(first.variety);
      }
      outLines.push(translatedSentences.join(' '));
    }

    if (matchCount === 0) return null;
    const metaLabel = varieties.join(', ');
    return {
      translation: outLines.join('\n'),
      alternatives: [],
      varieties,
      matchCount,
      note: metaLabel
        ? `Verified match from Kurdish Language Zazaki corpus (${matchCount} sentences · ${metaLabel}).`
        : `Verified match from Kurdish Language Zazaki corpus (${matchCount} sentences).`,
    };
  }

  public findRelevantExamples(
    text: string,
    sourceLang: string,
    limit = 3,
    targetLang = ''
  ): ZazakiTsvRow[] {
    if (this.rows.length === 0 || limit <= 0) return [];
    const tokens = tokenize(text);
    if (tokens.length === 0) return [];

    const index =
      sourceLang === 'zza'
        ? this.zzaTokenIndex
        : sourceLang === 'kmr'
        ? this.kmrTokenIndex
        : this.enTokenIndex;

    const scores = new Map<number, number>();
    for (const tok of tokens) {
      const hits = index.get(tok);
      if (!hits || hits.length === 0) continue;
      const weight = hits.length <= 15 ? 3 : hits.length <= 60 ? 2 : 1;
      for (const idx of hits) {
        scores.set(idx, (scores.get(idx) || 0) + weight);
      }
    }

    if (scores.size === 0) return [];

    const ranked = [...scores.entries()]
      .sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        return this.rows[a[0]].zza.length - this.rows[b[0]].zza.length;
      })
      .slice(0, limit * 4);

    const requiresKmr = sourceLang === 'kmr' || targetLang === 'kmr';
    const results: ZazakiTsvRow[] = [];
    const seen = new Set<string>();
    for (const [idx, score] of ranked) {
      if (score < 2 && tokens.length >= 2) continue;
      const row = this.rows[idx];
      if (requiresKmr && !row.kmr) continue;
      const key = normalizeKey(row.zza);
      if (seen.has(key)) continue;
      const srcText = sourceLang === 'zza' ? row.zza : sourceLang === 'kmr' ? row.kmr : row.en;
      if (!srcText || srcText.length > 180) continue;
      seen.add(key);
      results.push(row);
      if (results.length >= limit) break;
    }

    return results;
  }
}

export const zazakiTsvCorpus = new ZazakiTsvCorpus();

export function findZazakiTsvTranslation(
  text: string,
  direction: ZazakiTsvDirection
): ZazakiTsvMatch | null {
  return zazakiTsvCorpus.findExactMatch(text, direction);
}

export function findRelevantZazakiExamples(
  text: string,
  sourceLang: string,
  limit = 3,
  targetLang = ''
): ZazakiTsvRow[] {
  return zazakiTsvCorpus.findRelevantExamples(text, sourceLang, limit, targetLang);
}

export function getZazakiTsvCorpusSize(): number {
  return zazakiTsvCorpus.getSize();
}
