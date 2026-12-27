import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type TalyshTsvDirection = 'en-tly' | 'fa-tly' | 'tly-en' | 'tly-fa';

export interface TalyshTsvRow {
  en: string;
  fa: string;
  tly: string;
  variety: string;
  county: string;
  orthography: string;
  translator: string;
}

export interface TalyshTsvAlternative {
  text: string;
  latinPronunciation: string;
  register: string;
  note: string;
}

export interface TalyshTsvMatch {
  translation: string;
  alternatives: TalyshTsvAlternative[];
  varieties: string[];
  counties: string[];
  matchCount: number;
  note: string;
}

const TSV_RELATIVE_PATH = 'public/assets/aistudio/_____b142288b.tsv';

const STOP_WORDS = new Set([
  // English
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one',
  'our', 'out', 'has', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who',
  'did', 'get', 'may', 'say', 'she', 'use', 'him', 'its', 'that', 'with', 'have', 'this',
  'will', 'your', 'from', 'they', 'been', 'what', 'when', 'make', 'like', 'time', 'just',
  'know', 'take', 'into', 'some', 'them', 'very', 'then', 'than', 'were', 'also', 'would',
  'there', 'their', 'about', 'which', 'could', 'other',
  // Persian
  'است', 'بود', 'شد', 'را', 'به', 'از', 'در', 'با', 'برای', 'که', 'این', 'آن', 'من', 'تو',
  'او', 'ما', 'شما', 'آنها', 'هم', 'یا', 'و', 'نه', 'یک', 'می', 'های', 'ها', 'شدن', 'کردن',
  // Southern Talysh (folded without diacritics)
  'از', 'ت', 'ته', 'تو', 'ای', 'امه', 'شمه', 'اوون', 'اون', 'ام', 'هم', 'کو', 'را', 'دی',
  'نی', 'تا', 'بی', 'چه', 'چمه', 'اشته', 'چاوون', 'هسه', 'ببو', 'نیا', 'یه', 'ایگله', 'ایتا',
  'دا', 'کا', 'ها', 'دله', 'سر', 'ور', 'هر',
]);

function normalizeKey(input: string): string {
  return input
    .replace(/[\u200B\uFEFF\u0640\r]/g, '')
    .replace(/[\u200C\u200D]/g, ' ')
    .replace(/[’‘`]/g, "'")
    .replace(/[“”«»]/g, '"')
    // Fold Arabic/Persian keyboard variants & strip diacritics for forgiving lookup keys only
    .replace(/\u0643/g, 'ک')
    .replace(/[\u064A\u0649\u06CE]/g, 'ی')
    .replace(/[\u06BE\u06D5]/g, 'ه')
    .replace(/[\u06C6\u06CA\u06CB\u06CF\u06A4]/g, 'و')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .toLowerCase()
    .replace(/^[\s"'.,!?;:؛،؟…\-—()]+|[\s"'.,!?;:؛،؟…\-—()]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(input: string): string[] {
  const norm = normalizeKey(input);
  if (!norm) return [];
  const rawTokens = norm.split(/[\s.,!?;:؛،؟…\-—()"/]+/).filter(Boolean);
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

function pushUnique<T extends { text: string }>(arr: T[], seen: Set<string>, item: T): void {
  const key = normalizeKey(item.text);
  if (!key || seen.has(key)) return;
  seen.add(key);
  arr.push(item);
}

class TalyshTsvCorpus {
  private rows: TalyshTsvRow[] = [];
  private enIndex = new Map<string, TalyshTsvRow[]>();
  private faIndex = new Map<string, TalyshTsvRow[]>();
  private tlyIndex = new Map<string, TalyshTsvRow[]>();
  private enTokenIndex = new Map<string, number[]>();
  private faTokenIndex = new Map<string, number[]>();
  private tlyTokenIndex = new Map<string, number[]>();
  private loaded = false;

  constructor() {
    this.load();
  }

  private resolveTsvPath(): string | null {
    const candidates = [
      path.resolve(__dirname, '..', TSV_RELATIVE_PATH),
      path.resolve(process.cwd(), TSV_RELATIVE_PATH),
      path.resolve(__dirname, '..', 'dist/assets/aistudio/_____b142288b.tsv'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) return candidate;
    }
    return null;
  }

  private addToIndex(index: Map<string, TalyshTsvRow[]>, key: string, row: TalyshTsvRow): void {
    if (!key) return;
    const bucket = index.get(key);
    if (bucket) {
      if (!bucket.some((r) => r.tly === row.tly && r.en === row.en && r.fa === row.fa)) {
        bucket.push(row);
      }
    } else {
      index.set(key, [row]);
    }
  }

  private addToTokenIndex(index: Map<string, number[]>, text: string, rowIdx: number): void {
    if (text.length > 260) return;
    const tokens = tokenize(text);
    for (const tok of tokens) {
      const list = index.get(tok);
      if (list) {
        if (list.length < 400) list.push(rowIdx);
      } else {
        index.set(tok, [rowIdx]);
      }
    }
  }

  private load(): void {
    if (this.loaded) return;
    const filePath = this.resolveTsvPath();
    if (!filePath) {
      console.warn(`[TalyshTSV] Corpus file not found at ${TSV_RELATIVE_PATH}`);
      this.loaded = true;
      return;
    }

    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const lines = raw.split(/\r?\n/);
      // Skip header line
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (!line) continue;
        const cols = line.split('\t');
        const en = (cols[0] || '').trim();
        const fa = (cols[1] || '').trim();
        const tly = (cols[2] || '').trim();
        if (!tly || (!en && !fa)) continue;

        const row: TalyshTsvRow = {
          en,
          fa,
          tly,
          variety: (cols[3] || '').trim(),
          county: (cols[4] || '').trim(),
          orthography: (cols[5] || '').trim(),
          translator: (cols[6] || '').trim(),
        };

        const rowIdx = this.rows.length;
        this.rows.push(row);

        if (en) {
          this.addToIndex(this.enIndex, normalizeKey(en), row);
          this.addToTokenIndex(this.enTokenIndex, en, rowIdx);
        }
        if (fa) {
          this.addToIndex(this.faIndex, normalizeKey(fa), row);
          this.addToTokenIndex(this.faTokenIndex, fa, rowIdx);
        }
        this.addToIndex(this.tlyIndex, normalizeKey(tly), row);
        this.addToTokenIndex(this.tlyTokenIndex, tly, rowIdx);
      }

      this.loaded = true;
      console.log(
        `Loaded ${this.rows.length.toLocaleString()} Talysh TSV parallel sentences (EN: ${this.enIndex.size.toLocaleString()}, FA: ${this.faIndex.size.toLocaleString()}, TLY: ${this.tlyIndex.size.toLocaleString()}).`
      );
    } catch (err) {
      console.error('[TalyshTSV] Failed to parse TSV corpus:', err);
      this.loaded = true;
    }
  }

  public getSize(): number {
    return this.rows.length;
  }

  private lookupRows(sentence: string, direction: TalyshTsvDirection): TalyshTsvRow[] | undefined {
    const key = normalizeKey(sentence);
    if (!key) return undefined;
    if (direction === 'en-tly') return this.enIndex.get(key);
    if (direction === 'fa-tly') return this.faIndex.get(key);
    return this.tlyIndex.get(key);
  }

  private targetFromRow(row: TalyshTsvRow, direction: TalyshTsvDirection): string {
    if (direction === 'en-tly' || direction === 'fa-tly') return row.tly;
    if (direction === 'tly-en') return row.en;
    return row.fa;
  }

  public findExactMatch(text: string, direction: TalyshTsvDirection): TalyshTsvMatch | null {
    const trimmed = text.trim();
    if (!trimmed) return null;

    // 1. Direct full-string match
    const directRows = this.lookupRows(trimmed, direction);
    if (directRows && directRows.length > 0) {
      const primary = directRows[0];
      const primaryText = this.targetFromRow(primary, direction);
      if (!primaryText) return null;

      const varieties: string[] = [];
      const counties: string[] = [];
      const alternatives: TalyshTsvAlternative[] = [];
      const seenAlt = new Set<string>([normalizeKey(primaryText)]);

      for (const r of directRows) {
        if (r.variety && !varieties.includes(r.variety)) varieties.push(r.variety);
        if (r.county && !counties.includes(r.county)) counties.push(r.county);
        const altText = this.targetFromRow(r, direction);
        if (altText && alternatives.length < 4) {
          pushUnique(alternatives, seenAlt, {
            text: altText,
            latinPronunciation: '',
            register: r.variety || 'Southern Talysh',
            note: [r.variety, r.county].filter(Boolean).join(' · '),
          });
        }
      }

      const metaLabel = [varieties.join(', '), counties.join(', ')].filter(Boolean).join(' · ');
      return {
        translation: primaryText,
        alternatives,
        varieties,
        counties,
        matchCount: 1,
        note: metaLabel
          ? `Verified match from Kurdish Language Talysh corpus (${metaLabel}).`
          : 'Verified match from Kurdish Language Talysh corpus.',
      };
    }

    // 2. Multi-sentence / multi-line exact match (only if every non-empty sentence matches)
    const lines = trimmed.split(/\r?\n/);
    const outLines: string[] = [];
    const varieties: string[] = [];
    const counties: string[] = [];
    let matchCount = 0;

    for (const line of lines) {
      const lineTrim = line.trim();
      if (!lineTrim) {
        outLines.push('');
        continue;
      }
      const sentences = lineTrim.split(/(?<=[.!?؟])\s+/).filter(Boolean);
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
        if (first.county && !counties.includes(first.county)) counties.push(first.county);
      }
      outLines.push(translatedSentences.join(' '));
    }

    if (matchCount === 0) return null;
    const metaLabel = [varieties.join(', '), counties.join(', ')].filter(Boolean).join(' · ');
    return {
      translation: outLines.join('\n'),
      alternatives: [],
      varieties,
      counties,
      matchCount,
      note: metaLabel
        ? `Verified match from Kurdish Language Talysh corpus (${matchCount} sentences · ${metaLabel}).`
        : `Verified match from Kurdish Language Talysh corpus (${matchCount} sentences).`,
    };
  }

  public findRelevantExamples(
    text: string,
    sourceLang: string,
    targetLang: string,
    limit = 3
  ): TalyshTsvRow[] {
    if (this.rows.length === 0 || limit <= 0) return [];
    const tokens = tokenize(text);
    if (tokens.length === 0) return [];

    const index =
      sourceLang === 'tly'
        ? this.tlyTokenIndex
        : sourceLang === 'fa'
        ? this.faTokenIndex
        : this.enTokenIndex;

    const scores = new Map<number, number>();
    for (const tok of tokens) {
      const hits = index.get(tok);
      if (!hits || hits.length === 0) continue;
      const weight = hits.length <= 20 ? 3 : hits.length <= 80 ? 2 : 1;
      for (const idx of hits) {
        scores.set(idx, (scores.get(idx) || 0) + weight);
      }
    }

    if (scores.size === 0) return [];

    const ranked = [...scores.entries()]
      .sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        return this.rows[a[0]].tly.length - this.rows[b[0]].tly.length;
      })
      .slice(0, limit * 3);

    const results: TalyshTsvRow[] = [];
    const seen = new Set<string>();
    for (const [idx, score] of ranked) {
      if (score < 2 && tokens.length >= 2) continue;
      const row = this.rows[idx];
      const key = normalizeKey(row.tly);
      if (seen.has(key)) continue;
      const srcText = sourceLang === 'tly' ? row.tly : sourceLang === 'fa' ? row.fa : row.en;
      if (!srcText || srcText.length > 180) continue;
      seen.add(key);
      results.push(row);
      if (results.length >= limit) break;
    }

    void targetLang;
    return results;
  }
}

export const talyshTsvCorpus = new TalyshTsvCorpus();

export function findTalyshTsvTranslation(
  text: string,
  direction: TalyshTsvDirection
): TalyshTsvMatch | null {
  return talyshTsvCorpus.findExactMatch(text, direction);
}

export function findRelevantTalyshExamples(
  text: string,
  sourceLang: string,
  targetLang: string,
  limit = 3
): TalyshTsvRow[] {
  return talyshTsvCorpus.findRelevantExamples(text, sourceLang, targetLang, limit);
}

export function getTalyshTsvCorpusSize(): number {
  return talyshTsvCorpus.getSize();
}
