import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type TsvDirection = 'en-hac' | 'fa-hac' | 'hac-en' | 'hac-fa';

export interface HawramiTsvRow {
  en: string;
  fa: string;
  hac: string;
  variety: string;
  county: string;
  orthography: string;
  translator: string;
}

export interface HawramiTsvAlternative {
  text: string;
  latinPronunciation: string;
  register: string;
  note: string;
}

export interface HawramiTsvMatch {
  translation: string;
  alternatives: HawramiTsvAlternative[];
  varieties: string[];
  counties: string[];
  matchCount: number;
  note: string;
}

const TSV_RELATIVE_PATH = 'public/assets/aistudio/________9469d545.tsv';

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
  // Hawrami
  'ئە', 'بە', 'جە', 'و', 'کە', 'پەی', 'ئینە', 'ئانە', 'من', 'تۆ', 'ئاڎ', 'ئێمە', 'شمە',
  'یا', 'نە', 'یۆ', 'چێ', 'پاسە',
]);

function normalizeKey(input: string): string {
  return input
    .replace(/[\u200B\uFEFF\u0640\r]/g, '')
    .replace(/[\u200C\u200D]/g, ' ')
    .replace(/[’‘`]/g, "'")
    .replace(/[“”«»]/g, '"')
    // Normalize Arabic/Persian/Hawrami letter variants for forgiving lookup keys
    .replace(/\u0643/g, 'ک')
    .replace(/[\u064A\u0649\u06CD\u06D0\u063D\u06CE]/g, 'ی')
    .replace(/[\u068E\u068F\u0690\uFB86]/g, 'ڎ')
    .replace(/[\u06BE\u06D5\u0629]/g, 'ه')
    .replace(/[\u0622\u0623\u0625\u0671]/g, 'ا')
    .replace(/[\u06CB\u06CA\u06C6\uFBE2\u0624]/g, 'و')
    .replace(/\u06BC/g, 'ن')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .toLowerCase()
    .replace(/^[\s"'.,!?;:؛،؟…\-—()]+|[\s"'.,!?;:؛،؟…\-—()]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function expandEnglishContractions(text: string): string {
  return text
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\bi've\b/g, 'i have')
    .replace(/\bi'll\b/g, 'i will')
    .replace(/\byou're\b/g, 'you are')
    .replace(/\byou've\b/g, 'you have')
    .replace(/\byou'll\b/g, 'you will')
    .replace(/\bwe're\b/g, 'we are')
    .replace(/\bwe've\b/g, 'we have')
    .replace(/\bwe'll\b/g, 'we will')
    .replace(/\bthey're\b/g, 'they are')
    .replace(/\bthey've\b/g, 'they have')
    .replace(/\bthey'll\b/g, 'they will')
    .replace(/\bhe's\b/g, 'he is')
    .replace(/\bshe's\b/g, 'she is')
    .replace(/\bit's\b/g, 'it is')
    .replace(/\bthat's\b/g, 'that is')
    .replace(/\bthere's\b/g, 'there is')
    .replace(/\bwhat's\b/g, 'what is')
    .replace(/\bwho's\b/g, 'who is')
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bdoesn't\b/g, 'does not')
    .replace(/\bdidn't\b/g, 'did not')
    .replace(/\bisn't\b/g, 'is not')
    .replace(/\baren't\b/g, 'are not')
    .replace(/\bwasn't\b/g, 'was not')
    .replace(/\bweren't\b/g, 'were not')
    .replace(/\bhaven't\b/g, 'have not')
    .replace(/\bhasn't\b/g, 'has not')
    .replace(/\bhadn't\b/g, 'had not')
    .replace(/\bwouldn't\b/g, 'would not')
    .replace(/\bcouldn't\b/g, 'could not')
    .replace(/\bshouldn't\b/g, 'should not');
}

function normalizeLooseKey(input: string, isEnglish: boolean): string {
  let key = normalizeKey(input);
  if (!key) return '';
  if (isEnglish) {
    key = expandEnglishContractions(key);
    key = key.replace(/['"`.,!?;:…\-—()]+/g, ' ');
  } else {
    key = key
      .replace(/\u0695/g, 'ر')
      .replace(/\u06B5/g, 'ل')
      .replace(/\u0630/g, 'ڎ')
      .replace(/['"`.,!?;:؛،؟…\-—()«»]+/g, ' ');
  }
  return key.replace(/\s+/g, ' ').trim();
}

function normalizeSpacelessKey(input: string): string {
  return normalizeLooseKey(input, false).replace(/\s+/g, '');
}

function tokenize(input: string): string[] {
  const norm = normalizeKey(input);
  if (!norm) return [];
  const rawTokens = norm.split(/[\s.,!?;:؛،؟…\-—()"'/«»]+/).filter(Boolean);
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

class HawramiTsvCorpus {
  private rows: HawramiTsvRow[] = [];
  private enIndex = new Map<string, HawramiTsvRow[]>();
  private faIndex = new Map<string, HawramiTsvRow[]>();
  private hacIndex = new Map<string, HawramiTsvRow[]>();
  private enLooseIndex = new Map<string, HawramiTsvRow[]>();
  private faLooseIndex = new Map<string, HawramiTsvRow[]>();
  private hacLooseIndex = new Map<string, HawramiTsvRow[]>();
  private faSpacelessIndex = new Map<string, HawramiTsvRow[]>();
  private hacSpacelessIndex = new Map<string, HawramiTsvRow[]>();
  private enTokenIndex = new Map<string, number[]>();
  private faTokenIndex = new Map<string, number[]>();
  private hacTokenIndex = new Map<string, number[]>();
  private loaded = false;

  constructor() {
    this.load();
  }

  private resolveTsvPath(): string | null {
    const candidates = [
      path.resolve(__dirname, '..', TSV_RELATIVE_PATH),
      path.resolve(process.cwd(), TSV_RELATIVE_PATH),
      path.resolve(__dirname, '..', 'dist/assets/aistudio/________9469d545.tsv'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) return candidate;
    }
    return null;
  }

  private addToIndex(index: Map<string, HawramiTsvRow[]>, key: string, row: HawramiTsvRow): void {
    if (!key) return;
    const bucket = index.get(key);
    if (bucket) {
      // Avoid exact duplicate target text in the same bucket
      if (!bucket.some((r) => r.hac === row.hac && r.en === row.en && r.fa === row.fa)) {
        bucket.push(row);
      }
    } else {
      index.set(key, [row]);
    }
  }

  private addToTokenIndex(index: Map<string, number[]>, text: string, rowIdx: number): void {
    if (text.length > 400) return;
    const tokens = tokenize(text);
    for (const tok of tokens) {
      const list = index.get(tok);
      if (list) {
        if (list.length < 500) list.push(rowIdx);
      } else {
        index.set(tok, [rowIdx]);
      }
    }
  }

  private load(): void {
    if (this.loaded) return;
    const filePath = this.resolveTsvPath();
    if (!filePath) {
      console.warn(`[HawramiTSV] Corpus file not found at ${TSV_RELATIVE_PATH}`);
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
        const hac = (cols[2] || '').trim();
        if (!hac || (!en && !fa)) continue;

        const row: HawramiTsvRow = {
          en,
          fa,
          hac,
          variety: (cols[3] || '').trim(),
          county: (cols[4] || '').trim(),
          orthography: (cols[5] || '').trim(),
          translator: (cols[6] || '').trim(),
        };

        const rowIdx = this.rows.length;
        this.rows.push(row);

        if (en) {
          this.addToIndex(this.enIndex, normalizeKey(en), row);
          this.addToIndex(this.enLooseIndex, normalizeLooseKey(en, true), row);
          this.addToTokenIndex(this.enTokenIndex, en, rowIdx);
        }
        if (fa) {
          this.addToIndex(this.faIndex, normalizeKey(fa), row);
          this.addToIndex(this.faLooseIndex, normalizeLooseKey(fa, false), row);
          const faNoSpace = normalizeSpacelessKey(fa);
          if (faNoSpace.length >= 4) {
            this.addToIndex(this.faSpacelessIndex, faNoSpace, row);
          }
          this.addToTokenIndex(this.faTokenIndex, fa, rowIdx);
        }
        this.addToIndex(this.hacIndex, normalizeKey(hac), row);
        this.addToIndex(this.hacLooseIndex, normalizeLooseKey(hac, false), row);
        const hacNoSpace = normalizeSpacelessKey(hac);
        if (hacNoSpace.length >= 4) {
          this.addToIndex(this.hacSpacelessIndex, hacNoSpace, row);
        }
        this.addToTokenIndex(this.hacTokenIndex, hac, rowIdx);
      }

      this.loaded = true;
      console.log(
        `Loaded ${this.rows.length.toLocaleString()} Hawrami TSV parallel sentences (EN: ${this.enIndex.size.toLocaleString()}, FA: ${this.faIndex.size.toLocaleString()}, HAC: ${this.hacIndex.size.toLocaleString()}).`
      );
    } catch (err) {
      console.error('[HawramiTSV] Failed to parse TSV corpus:', err);
      this.loaded = true;
    }
  }

  public getSize(): number {
    return this.rows.length;
  }

  private lookupRows(sentence: string, direction: TsvDirection): HawramiTsvRow[] | undefined {
    const key = normalizeKey(sentence);
    if (!key) return undefined;

    if (direction === 'en-hac') {
      const exact = this.enIndex.get(key);
      if (exact && exact.length > 0) return exact;
      return this.enLooseIndex.get(normalizeLooseKey(sentence, true));
    }

    if (direction === 'fa-hac') {
      const exact = this.faIndex.get(key);
      if (exact && exact.length > 0) return exact;
      const loose = this.faLooseIndex.get(normalizeLooseKey(sentence, false));
      if (loose && loose.length > 0) return loose;
      const noSpace = normalizeSpacelessKey(sentence);
      if (noSpace.length >= 4) return this.faSpacelessIndex.get(noSpace);
      return undefined;
    }

    const exact = this.hacIndex.get(key);
    if (exact && exact.length > 0) return exact;
    const loose = this.hacLooseIndex.get(normalizeLooseKey(sentence, false));
    if (loose && loose.length > 0) return loose;
    const noSpace = normalizeSpacelessKey(sentence);
    if (noSpace.length >= 4) return this.hacSpacelessIndex.get(noSpace);
    return undefined;
  }

  private targetFromRow(row: HawramiTsvRow, direction: TsvDirection): string {
    if (direction === 'en-hac' || direction === 'fa-hac') return row.hac;
    if (direction === 'hac-en') return row.en;
    return row.fa;
  }

  public findExactMatch(text: string, direction: TsvDirection): HawramiTsvMatch | null {
    const trimmed = text.trim();
    if (!trimmed) return null;

    // 1. Direct full-string match (exact key, then keyboard/punctuation/spacing-tolerant key)
    const directRows = this.lookupRows(trimmed, direction);
    if (directRows && directRows.length > 0) {
      const primary = directRows[0];
      const primaryText = this.targetFromRow(primary, direction);
      if (!primaryText) return null;

      const varieties: string[] = [];
      const counties: string[] = [];
      const alternatives: HawramiTsvAlternative[] = [];
      const seenAlt = new Set<string>([normalizeKey(primaryText)]);

      for (const r of directRows) {
        if (r.variety && !varieties.includes(r.variety)) varieties.push(r.variety);
        if (r.county && !counties.includes(r.county)) counties.push(r.county);
        const altText = this.targetFromRow(r, direction);
        if (altText && alternatives.length < 6) {
          pushUnique(alternatives, seenAlt, {
            text: altText,
            latinPronunciation: '',
            register: r.variety || 'Hawrami',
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
          ? `Verified match from Kurdish Language Hawrami corpus (${metaLabel}).`
          : 'Verified match from Kurdish Language Hawrami corpus.',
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
        ? `Verified match from Kurdish Language Hawrami corpus (${matchCount} sentences · ${metaLabel}).`
        : `Verified match from Kurdish Language Hawrami corpus (${matchCount} sentences).`,
    };
  }

  public findRelevantExamples(
    text: string,
    sourceLang: string,
    targetLang: string,
    limit = 5
  ): HawramiTsvRow[] {
    if (this.rows.length === 0 || limit <= 0) return [];
    const tokens = tokenize(text);
    if (tokens.length === 0) return [];

    const isEn = sourceLang !== 'hac' && sourceLang !== 'fa';
    const normQuery = normalizeLooseKey(text, isEn);

    const index =
      sourceLang === 'hac'
        ? this.hacTokenIndex
        : sourceLang === 'fa'
        ? this.faTokenIndex
        : this.enTokenIndex;

    const scores = new Map<number, number>();
    const hitCounts = new Map<number, number>();
    for (const tok of tokens) {
      const hits = index.get(tok);
      if (!hits || hits.length === 0) continue;
      const weight = hits.length <= 15 ? 4 : hits.length <= 60 ? 2.5 : hits.length <= 180 ? 1.5 : 1;
      for (const idx of hits) {
        scores.set(idx, (scores.get(idx) || 0) + weight);
        hitCounts.set(idx, (hitCounts.get(idx) || 0) + 1);
      }
    }

    if (scores.size === 0) return [];

    const ranked = [...scores.entries()]
      .map(([idx, rawScore]) => {
        const row = this.rows[idx];
        const srcText = sourceLang === 'hac' ? row.hac : sourceLang === 'fa' ? row.fa : row.en;
        const srcTokens = tokenize(srcText);
        const matched = hitCounts.get(idx) || 0;
        const denom = Math.max(1, tokens.length + srcTokens.length);
        const dice = (2 * matched) / denom;
        let finalScore = rawScore + dice * 6;
        if (normQuery.length >= 6) {
          const normSrc = normalizeLooseKey(srcText, isEn);
          if (normSrc.includes(normQuery) || normQuery.includes(normSrc)) {
            finalScore += 8;
          }
        }
        return { idx, finalScore, matched, len: srcText.length };
      })
      .sort((a, b) => {
        if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
        return a.len - b.len;
      })
      .slice(0, limit * 4);

    const results: HawramiTsvRow[] = [];
    const seen = new Set<string>();
    for (const item of ranked) {
      if (tokens.length >= 3 && item.matched < 1) continue;
      const row = this.rows[item.idx];
      const key = normalizeKey(row.hac);
      if (seen.has(key)) continue;
      const srcText = sourceLang === 'hac' ? row.hac : sourceLang === 'fa' ? row.fa : row.en;
      if (!srcText || srcText.length > 360) continue;
      seen.add(key);
      results.push(row);
      if (results.length >= limit) break;
    }

    void targetLang;
    return results;
  }
}

export const hawramiTsvCorpus = new HawramiTsvCorpus();

export function findHawramiTsvTranslation(text: string, direction: TsvDirection): HawramiTsvMatch | null {
  return hawramiTsvCorpus.findExactMatch(text, direction);
}

export function findRelevantHawramiExamples(
  text: string,
  sourceLang: string,
  targetLang: string,
  limit = 5
): HawramiTsvRow[] {
  return hawramiTsvCorpus.findRelevantExamples(text, sourceLang, targetLang, limit);
}

export function getHawramiTsvCorpusSize(): number {
  return hawramiTsvCorpus.getSize();
}
