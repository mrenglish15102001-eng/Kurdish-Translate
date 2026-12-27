import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type KalhuriTsvDirection = 'en-sdh' | 'fa-sdh' | 'sdh-en' | 'sdh-fa';

export interface KalhuriTsvRow {
  en: string;
  fa: string;
  sdh: string;
  variety: string;
  county: string;
  orthography: string;
  translator: string;
}

export interface KalhuriTsvAlternative {
  text: string;
  latinPronunciation: string;
  register: string;
  note: string;
}

export interface KalhuriTsvMatch {
  translation: string;
  alternatives: KalhuriTsvAlternative[];
  varieties: string[];
  counties: string[];
  matchCount: number;
  note: string;
}

const TSV_RELATIVE_PATH = 'public/assets/aistudio/________083cc22b.tsv';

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
  // Kalhuri / Southern Kurdish
  'م', 'من', 'ت', 'تو', 'ئەو', 'ئەۊ', 'ئیمە', 'ئیوە', 'ئەوان', 'لە', 'وە', 'ئڕا', 'ئەڕای',
  'گ', 'ک', 'کە', 'و', 'ها', 'بۊ', 'بی', 'هە', 'یە', 'یەێ', 'چە', 'خوەم', 'خوەد', 'خوەێ',
  'دی', 'ئەمان', 'ئەمانێ', 'بەڵام', 'یا', 'تا', 'هەر', 'گشت',
]);

function normalizeKey(input: string): string {
  return input
    .replace(/[\u200B\uFEFF\u0640\r]/g, '')
    .replace(/[\u200C\u200D]/g, ' ')
    .replace(/[’‘`]/g, "'")
    .replace(/[“”«»]/g, '"')
    // Fold Arabic/Persian/Southern Kurdish keyboard variants for forgiving lookup keys only
    .replace(/\u0643/g, 'ک')
    .replace(/[\u064A\u0649\u06CE]/g, 'ی')
    .replace(/[\u06BE\u06D5]/g, 'ه')
    .replace(/[\u06C6\u06CA\u06CB\u06CF\u06A4]/g, 'و')
    .replace(/\u06B5/g, 'ل')
    .replace(/\u0695/g, 'ر')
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

class KalhuriTsvCorpus {
  private rows: KalhuriTsvRow[] = [];
  private enIndex = new Map<string, KalhuriTsvRow[]>();
  private faIndex = new Map<string, KalhuriTsvRow[]>();
  private sdhIndex = new Map<string, KalhuriTsvRow[]>();
  private enTokenIndex = new Map<string, number[]>();
  private faTokenIndex = new Map<string, number[]>();
  private sdhTokenIndex = new Map<string, number[]>();
  private loaded = false;

  constructor() {
    this.load();
  }

  private resolveTsvPath(): string | null {
    const candidates = [
      path.resolve(__dirname, '..', TSV_RELATIVE_PATH),
      path.resolve(process.cwd(), TSV_RELATIVE_PATH),
      path.resolve(__dirname, '..', 'dist/assets/aistudio/________083cc22b.tsv'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) return candidate;
    }
    return null;
  }

  private addToIndex(index: Map<string, KalhuriTsvRow[]>, key: string, row: KalhuriTsvRow): void {
    if (!key) return;
    const bucket = index.get(key);
    if (bucket) {
      if (!bucket.some((r) => r.sdh === row.sdh && r.en === row.en && r.fa === row.fa)) {
        bucket.push(row);
      }
    } else {
      index.set(key, [row]);
    }
  }

  private addToTokenIndex(index: Map<string, number[]>, text: string, rowIdx: number): void {
    if (text.length > 220) return;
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
      console.warn(`[KalhuriTSV] Corpus file not found at ${TSV_RELATIVE_PATH}`);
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
        const sdh = (cols[2] || '').trim();
        if (!sdh || (!en && !fa)) continue;

        const row: KalhuriTsvRow = {
          en,
          fa,
          sdh,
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
        this.addToIndex(this.sdhIndex, normalizeKey(sdh), row);
        this.addToTokenIndex(this.sdhTokenIndex, sdh, rowIdx);
      }

      this.loaded = true;
      console.log(
        `Loaded ${this.rows.length.toLocaleString()} Kalhuri TSV parallel sentences (EN: ${this.enIndex.size.toLocaleString()}, FA: ${this.faIndex.size.toLocaleString()}, SDH: ${this.sdhIndex.size.toLocaleString()}).`
      );
    } catch (err) {
      console.error('[KalhuriTSV] Failed to parse TSV corpus:', err);
      this.loaded = true;
    }
  }

  public getSize(): number {
    return this.rows.length;
  }

  private lookupRows(sentence: string, direction: KalhuriTsvDirection): KalhuriTsvRow[] | undefined {
    const key = normalizeKey(sentence);
    if (!key) return undefined;
    if (direction === 'en-sdh') return this.enIndex.get(key);
    if (direction === 'fa-sdh') return this.faIndex.get(key);
    return this.sdhIndex.get(key);
  }

  private targetFromRow(row: KalhuriTsvRow, direction: KalhuriTsvDirection): string {
    if (direction === 'en-sdh' || direction === 'fa-sdh') return row.sdh;
    if (direction === 'sdh-en') return row.en;
    return row.fa;
  }

  public findExactMatch(text: string, direction: KalhuriTsvDirection): KalhuriTsvMatch | null {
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
      const alternatives: KalhuriTsvAlternative[] = [];
      const seenAlt = new Set<string>([normalizeKey(primaryText)]);

      for (const r of directRows) {
        if (r.variety && !varieties.includes(r.variety)) varieties.push(r.variety);
        if (r.county && !counties.includes(r.county)) counties.push(r.county);
        const altText = this.targetFromRow(r, direction);
        if (altText && alternatives.length < 4) {
          pushUnique(alternatives, seenAlt, {
            text: altText,
            latinPronunciation: '',
            register: r.variety || 'Kalhuri',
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
          ? `Verified match from Kurdish Language Kalhuri corpus (${metaLabel}).`
          : 'Verified match from Kurdish Language Kalhuri corpus.',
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
        ? `Verified match from Kurdish Language Kalhuri corpus (${matchCount} sentences · ${metaLabel}).`
        : `Verified match from Kurdish Language Kalhuri corpus (${matchCount} sentences).`,
    };
  }

  public findRelevantExamples(
    text: string,
    sourceLang: string,
    targetLang: string,
    limit = 3
  ): KalhuriTsvRow[] {
    if (this.rows.length === 0 || limit <= 0) return [];
    const tokens = tokenize(text);
    if (tokens.length === 0) return [];

    const index =
      sourceLang === 'sdh'
        ? this.sdhTokenIndex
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
        return this.rows[a[0]].sdh.length - this.rows[b[0]].sdh.length;
      })
      .slice(0, limit * 3);

    const results: KalhuriTsvRow[] = [];
    const seen = new Set<string>();
    for (const [idx, score] of ranked) {
      if (score < 2 && tokens.length >= 2) continue;
      const row = this.rows[idx];
      const key = normalizeKey(row.sdh);
      if (seen.has(key)) continue;
      const srcText = sourceLang === 'sdh' ? row.sdh : sourceLang === 'fa' ? row.fa : row.en;
      if (!srcText || srcText.length > 160) continue;
      seen.add(key);
      results.push(row);
      if (results.length >= limit) break;
    }

    void targetLang;
    return results;
  }
}

export const kalhuriTsvCorpus = new KalhuriTsvCorpus();

export function findKalhuriTsvTranslation(
  text: string,
  direction: KalhuriTsvDirection
): KalhuriTsvMatch | null {
  return kalhuriTsvCorpus.findExactMatch(text, direction);
}

export function findRelevantKalhuriExamples(
  text: string,
  sourceLang: string,
  targetLang: string,
  limit = 3
): KalhuriTsvRow[] {
  return kalhuriTsvCorpus.findRelevantExamples(text, sourceLang, targetLang, limit);
}

export function getKalhuriTsvCorpusSize(): number {
  return kalhuriTsvCorpus.getSize();
}
