import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { HAWRAMI_CORPUS } from '../src/data/hawramiCorpus.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SUPPORTED_LANG_CODES = [
  'ckb',
  'kmr',
  'hac',
  'zza',
  'sdh',
  'lki',
  'lrc',
  'tly',
  'bal',
  'glk',
  'en',
  'fa',
  'ar',
  'tr',
] as const;

export type CorpusLangCode = (typeof SUPPORTED_LANG_CODES)[number];

const SUPPORTED_LANG_SET = new Set<string>(SUPPORTED_LANG_CODES);

const ARABIC_SCRIPT_LANGS = new Set<string>([
  'ckb',
  'hac',
  'sdh',
  'lki',
  'lrc',
  'tly',
  'bal',
  'glk',
  'fa',
  'ar',
]);

export interface DatasetRecord {
  id: string;
  name: string;
  fileName: string;
  uploadedAt: number;
  languages: string[];
  pairCount: number;
  isBuiltIn: boolean;
  varieties: string[];
  counties: string[];
  orthographies: string[];
  columns: string[];
}

export interface EntryRow {
  datasetId: string;
  datasetName: string;
  isBuiltIn: boolean;
  texts: Record<string, string>;
  latin: string;
  variety: string;
  county: string;
  orthography: string;
  translator: string;
  note: string;
  sourceRowIndex: number;
}

export interface CorpusAlternative {
  text: string;
  latinPronunciation: string;
  register: string;
  note: string;
}

export interface CorpusMatchResult {
  translation: string;
  latinScript: string;
  latinPronunciation: string;
  alternatives: CorpusAlternative[];
  varieties: string[];
  counties: string[];
  datasetIds: string[];
  datasetNames: string[];
  matchCount: number;
  matchType: 'exact-direct' | 'exact-bridge' | 'exact-multi';
  bridgeLanguage?: string;
  note: string;
}

export interface PhraseMatch {
  sourceText: string;
  targetText: string;
  sourceLang: string;
  targetLang: string;
  variety: string;
  datasetName: string;
}

export interface CorpusWordHint {
  queryWord: string;
  matchCount: number;
  candidates: Array<{
    word: string;
    count: number;
    score: number;
    varieties: string[];
  }>;
  samplePairs: Array<{
    sourceText: string;
    targetText: string;
    variety: string;
  }>;
}

export interface UploadDatasetInput {
  fileName: string;
  content: string;
  name?: string;
  sourceLangHint?: string;
  targetLangHint?: string;
  variety?: string;
  county?: string;
  orthography?: string;
}

interface StoredRegistryEntry {
  id: string;
  name: string;
  fileName: string;
  storedFile: string;
  uploadedAt: number;
  sourceLangHint?: string;
  targetLangHint?: string;
  variety?: string;
  county?: string;
  orthography?: string;
}

interface BuiltInSpec {
  id: string;
  name: string;
  relPath: string;
  distRelPath: string;
  columnMap: Record<number, string>;
  metaMap: {
    variety?: number;
    county?: number;
    orthography?: number;
    translator?: number;
    note?: number;
  };
  defaultVariety?: string;
  defaultOrthography?: string;
}

const BUILTIN_TSV_SPECS: BuiltInSpec[] = [
  {
    id: 'builtin-hawrami-tsv',
    name: 'Hawrami Parallel Corpus',
    relPath: 'public/assets/aistudio/________9469d545.tsv',
    distRelPath: 'dist/assets/aistudio/________9469d545.tsv',
    columnMap: { 0: 'en', 1: 'fa', 2: 'hac' },
    metaMap: { variety: 3, county: 4, orthography: 5, translator: 6 },
    defaultOrthography: 'Hawrami',
  },
  {
    id: 'builtin-hawrami-verified-glossary',
    name: 'Hawrami Verified Glossary',
    relPath: 'public/assets/aistudio/hawrami_verified_glossary.tsv',
    distRelPath: 'dist/assets/aistudio/hawrami_verified_glossary.tsv',
    columnMap: { 0: 'en', 1: 'fa', 2: 'hac' },
    metaMap: { variety: 3, county: 4, orthography: 5, translator: 6, note: 7 },
    defaultVariety: 'Hawraman Takht',
    defaultOrthography: 'Hawrami',
  },
  {
    id: 'builtin-hawrami-takht-lexicon',
    name: 'Hawrami Takht Lexicon & Examples',
    relPath: 'public/assets/aistudio/hawrami_takht_lexicon.tsv',
    distRelPath: 'dist/assets/aistudio/hawrami_takht_lexicon.tsv',
    columnMap: { 0: 'fa', 1: 'hac' },
    metaMap: { variety: 2, county: 3, orthography: 4, translator: 5, note: 6 },
    defaultVariety: 'Hawraman Takht',
    defaultOrthography: 'Hawrami',
  },
  {
    id: 'builtin-hawrami-sentences-28',
    name: 'Hawrami Sentences & Variants',
    relPath: 'public/assets/aistudio/hawrami_sentences_28.tsv',
    distRelPath: 'dist/assets/aistudio/hawrami_sentences_28.tsv',
    columnMap: { 0: 'fa', 1: 'hac' },
    metaMap: { variety: 2, county: 3, orthography: 4, translator: 5, note: 6 },
    defaultVariety: 'Hawrami',
    defaultOrthography: 'Hawrami',
  },
  {
    id: 'builtin-hawrami-sorani-genesis',
    name: 'Hawrami–Sorani Genesis (Verses, Vocab & Verbs)',
    relPath: 'public/assets/aistudio/hawrami_sorani_genesis.tsv',
    distRelPath: 'dist/assets/aistudio/hawrami_sorani_genesis.tsv',
    columnMap: { 0: 'ckb', 1: 'hac' },
    metaMap: { variety: 2, county: 3, orthography: 4, translator: 5, note: 6 },
    defaultVariety: 'Hawrami',
    defaultOrthography: 'Hawrami',
  },
  {
    id: 'builtin-hawrami-grammar-rules',
    name: 'Hawrami Grammar Rules & Conjugations',
    relPath: 'public/assets/aistudio/hawrami_grammar_rules.tsv',
    distRelPath: 'dist/assets/aistudio/hawrami_grammar_rules.tsv',
    columnMap: { 0: 'ckb', 1: 'hac' },
    metaMap: { variety: 2, county: 3, orthography: 4, translator: 5, note: 6 },
    defaultVariety: 'Hawrami',
    defaultOrthography: 'Hawrami',
  },
  {
    id: 'builtin-zazaki-dimli-tsv',
    name: 'Zazaki (Dimli) Parallel Corpus',
    relPath: 'public/assets/aistudio/Zazaki__Dimli__d6ab8b87.tsv',
    distRelPath: 'dist/assets/aistudio/Zazaki__Dimli__d6ab8b87.tsv',
    columnMap: { 0: 'en', 1: 'kmr', 2: 'zza' },
    metaMap: { variety: 3, county: 4, orthography: 5, translator: 6 },
    defaultOrthography: 'Zazaki',
  },
  {
    id: 'builtin-zazaki-extra-tsv',
    name: 'Zazaki Extended Parallel Corpus',
    relPath: 'public/assets/aistudio/_______b4f2b24a.tsv',
    distRelPath: 'dist/assets/aistudio/_______b4f2b24a.tsv',
    columnMap: { 0: 'en', 1: 'zza' },
    metaMap: { variety: 2, county: 3, orthography: 4, translator: 5 },
    defaultOrthography: 'Zazaki',
  },
  {
    id: 'builtin-laki-tsv',
    name: 'Laki Parallel Corpus',
    relPath: 'public/assets/aistudio/_____5f7cc38a.tsv',
    distRelPath: 'dist/assets/aistudio/_____5f7cc38a.tsv',
    columnMap: { 0: 'en', 1: 'fa', 2: 'lki' },
    metaMap: { variety: 3, county: 4, orthography: 5, translator: 6 },
    defaultOrthography: 'Laki Kurdish',
  },
  {
    id: 'builtin-luri-tsv',
    name: 'Luri (Bakhtiari) Parallel Corpus',
    relPath: 'public/assets/aistudio/______________f4d61ce6.tsv',
    distRelPath: 'dist/assets/aistudio/______________f4d61ce6.tsv',
    columnMap: { 0: 'en', 1: 'fa', 2: 'lrc' },
    metaMap: { variety: 3, county: 4, orthography: 5, translator: 6 },
    defaultOrthography: 'Pāpêrik',
  },
  {
    id: 'builtin-kalhuri-tsv',
    name: 'Kalhuri (Southern Kurdish) Parallel Corpus',
    relPath: 'public/assets/aistudio/________083cc22b.tsv',
    distRelPath: 'dist/assets/aistudio/________083cc22b.tsv',
    columnMap: { 0: 'en', 1: 'fa', 2: 'sdh' },
    metaMap: { variety: 3, county: 4, orthography: 5, translator: 6 },
    defaultOrthography: 'Southern Kurdish',
  },
  {
    id: 'builtin-kalhuri-extended-tsv',
    name: 'Kalhuri (Southern Kurdish) Extended Corpus',
    relPath: 'public/assets/aistudio/kalhuri_extended_corpus.tsv',
    distRelPath: 'dist/assets/aistudio/kalhuri_extended_corpus.tsv',
    columnMap: { 0: 'en', 1: 'fa', 2: 'sdh' },
    metaMap: { variety: 3, county: 4, orthography: 5, translator: 6 },
    defaultOrthography: 'Southern Kurdish',
  },
  {
    id: 'builtin-talysh-tsv',
    name: 'Talysh Parallel Corpus',
    relPath: 'public/assets/aistudio/_____b142288b.tsv',
    distRelPath: 'dist/assets/aistudio/_____b142288b.tsv',
    columnMap: { 0: 'en', 1: 'fa', 2: 'tly' },
    metaMap: { variety: 3, county: 4, orthography: 5, translator: 6 },
  },
  {
    id: 'builtin-gilaki-tsv',
    name: 'Gilaki Parallel Corpus',
    relPath: 'public/assets/aistudio/_______ffed6d8c.tsv',
    distRelPath: 'dist/assets/aistudio/_______ffed6d8c.tsv',
    columnMap: { 0: 'en', 1: 'fa', 2: 'glk' },
    metaMap: { variety: 3, county: 4, orthography: 5, translator: 6 },
  },
];

interface BuiltInJsonlSpec {
  id: string;
  name: string;
  relPath: string;
  distRelPath: string;
  defaultOrthography?: string;
}

const BUILTIN_JSONL_SPECS: BuiltInJsonlSpec[] = [
  {
    id: 'builtin-hawrami-eng-jsonl',
    name: 'Hawrami–English Extended Pairs',
    relPath: 'public/assets/aistudio/Paste_December_25__2026_-_12_17PM_751f3b87',
    distRelPath: 'dist/assets/aistudio/Paste_December_25__2026_-_12_17PM_751f3b87',
    defaultOrthography: 'Hawrami',
  },
  {
    id: 'builtin-hawrami-eng-corpus-v2',
    name: 'Hawrami–English Parallel Corpus',
    relPath: 'public/assets/aistudio/Paste_December_27__2026_-_11_52AM_6b9935ea',
    distRelPath: 'dist/assets/aistudio/Paste_December_27__2026_-_11_52AM_6b9935ea',
    defaultOrthography: 'Hawrami',
  },
  {
    id: 'builtin-kalhuri-eng-jsonl',
    name: 'Kalhuri–English Extended Pairs',
    relPath: 'public/assets/aistudio/Paste_December_25__2026_-_5_14PM_87fc991e',
    distRelPath: 'dist/assets/aistudio/Paste_December_25__2026_-_5_14PM_87fc991e',
    defaultOrthography: 'Southern Kurdish',
  },
  {
    id: 'builtin-kalhuri-eng-corpus-v2',
    name: 'Kalhuri–English Parallel Corpus',
    relPath: 'public/assets/aistudio/Paste_December_27__2026_-_12_05PM_a005c04d',
    distRelPath: 'dist/assets/aistudio/Paste_December_27__2026_-_12_05PM_a005c04d',
    defaultOrthography: 'Southern Kurdish',
  },
];

const FLORES_TAG_TO_LANG: Record<string, string> = {
  hac_arab: 'hac',
  eng_latn: 'en',
  pes_arab: 'fa',
  fas_arab: 'fa',
  ckb_arab: 'ckb',
  kmr_latn: 'kmr',
  zza_latn: 'zza',
  sdh_arab: 'sdh',
  lki_arab: 'lki',
  lrc_arab: 'lrc',
  tly_arab: 'tly',
  tly_latn: 'tly',
  bal_arab: 'bal',
  glk_arab: 'glk',
  arb_arab: 'ar',
  ara_arab: 'ar',
  tur_latn: 'tr',
};

const DATA_DIR = path.resolve(process.cwd(), 'data', 'datasets');
const REGISTRY_PATH = path.join(DATA_DIR, 'registry.json');

const LANG_DISPLAY_NAMES: Record<string, string> = {
  ckb: 'Sorani',
  kmr: 'Kurmanji',
  hac: 'Hawrami',
  zza: 'Zazaki',
  sdh: 'Kalhuri',
  lki: 'Laki',
  lrc: 'Luri',
  tly: 'Talysh',
  bal: 'Balochi',
  glk: 'Gilaki',
  en: 'English',
  fa: 'Persian',
  ar: 'Arabic',
  tr: 'Turkish',
};

const STOP_WORDS = new Set([
  // English
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one',
  'our', 'out', 'has', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who',
  'did', 'get', 'may', 'say', 'she', 'use', 'him', 'its', 'that', 'with', 'have', 'this',
  'will', 'your', 'from', 'they', 'been', 'what', 'when', 'make', 'like', 'time', 'just',
  'know', 'take', 'into', 'some', 'them', 'very', 'then', 'than', 'were', 'also', 'would',
  'there', 'their', 'about', 'which', 'could', 'other',
  // Persian / Arabic common
  'است', 'بود', 'شد', 'را', 'به', 'از', 'در', 'با', 'برای', 'که', 'این', 'آن', 'من', 'تو',
  'او', 'ما', 'شما', 'آنها', 'هم', 'یا', 'و', 'نه', 'یک', 'می', 'های', 'ها', 'شدن', 'کردن',
  'في', 'من', 'على', 'الى', 'هو', 'هي', 'ان', 'لا', 'ما', 'مع', 'عن', 'هذا', 'هذه', 'كان',
  // Kurdish / regional common (normalized)
  'له', 'به', 'وه', 'که', 'بو', 'ئه', 'ئو', 'هه', 'جه', 'په', 'چه', 'نه', 'یه', 'يو',
  'bo', 'ji', 'li', 'ku', 'ez', 'tu', 'ew', 'em', 'de', 'ra', 're', 'bi', 'ke', 'no', 'na',
  've', 'bir', 'bu', 'da', 'de', 'ile', 'icin', 'gibi', 'olarak', 'var', 'yok',
]);

const HEADER_LANG_ALIASES: Array<{ code: string; patterns: RegExp[] }> = [
  { code: 'en', patterns: [/^en($|_|\s)/i, /\benglish\b/i, /\beng\b/i] },
  { code: 'fa', patterns: [/^fa($|_|\s)/i, /\bpersian\b/i, /\bfarsi\b/i] },
  { code: 'ckb', patterns: [/^ckb($|_|\s)/i, /\bsorani\b/i, /\bcentral\s*kurdish\b/i, /سۆرانی/] },
  { code: 'kmr', patterns: [/^kmr($|_|\s)/i, /\bkurmanji\b/i, /\bkurmanci\b/i, /\bnorthern\s*kurdish\b/i] },
  { code: 'hac', patterns: [/^hac($|_|\s)/i, /\bhawrami\b/i, /\bhewrami\b/i, /\bhorami\b/i, /\bgorani\b/i, /هەورامی|هورام/] },
  { code: 'zza', patterns: [/^zza($|_|\s)/i, /\bzazaki\b/i, /\bzaza\b/i, /\bdimli\b/i, /\bkirmancki\b/i] },
  { code: 'sdh', patterns: [/^sdh($|_|\s)/i, /\bkalhuri\b/i, /\bkelhuri\b/i, /\bsouthern\s*kurdish\b/i, /\bkirmashani\b/i, /کەلهوڕی|کلهر/] },
  { code: 'lki', patterns: [/^lki($|_|\s)/i, /\blaki\b/i, /\bleki\b/i, /لەکی|لک/] },
  { code: 'lrc', patterns: [/^lrc($|_|\s)/i, /\bluri\b/i, /\blori\b/i, /\bbakhtiari\b/i, /لری|لوڕی/] },
  { code: 'tly', patterns: [/^tly($|_|\s)/i, /\btalysh\b/i, /\btaleshi\b/i, /\btolisi\b/i, /تالش/] },
  { code: 'bal', patterns: [/^bal($|_|\s)/i, /\bbalochi\b/i, /\bbaluchi\b/i, /بلوچ/] },
  { code: 'glk', patterns: [/^glk($|_|\s)/i, /\bgilaki\b/i, /\bgileki\b/i, /گیل/] },
  { code: 'ar', patterns: [/^ar($|_|\s)/i, /\barabic\b/i, /العربية|عربي|عەرەبی/] },
  { code: 'tr', patterns: [/^tr($|_|\s)/i, /\bturkish\b/i, /\bturkce\b/i, /türkçe/i] },
];

export function normalizeLookupKey(input: string, lang?: string): string {
  const base = input
    .replace(/[\u200B\uFEFF\u0640\r]/g, '')
    .replace(/[\u0647\u06BE]\u200C/g, 'ه')
    .replace(/[\u200C\u200D]/g, ' ')
    .replace(/[’‘`]/g, "'")
    .replace(/[“”«»]/g, '"')
    // Fold Arabic/Persian/Kurdish/Hawrami/Laki/Luri/Gilaki/Talysh letter variants in lookup keys only
    .replace(/\u0643/g, 'ک')
    .replace(/[\u064A\u0649\u06CD\u06D0\u063D\u06CE]/g, 'ی')
    .replace(/[\u068E\u068F\u0690\uFB86]/g, 'ڎ')
    .replace(/[\u06BE\u06D5\u0629]/g, 'ه')
    .replace(/[\u0622\u0623\u0625\u0671]/g, 'ا')
    .replace(/[\u06CB\u06CA\u06C6\u06C9\u06CF\uFBE2\u0624]/g, 'و')
    .replace(/\u06BC/g, 'ن')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .toLowerCase();

  // Fold Latin Kurdish/Zazaki/Turkish diacritics for forgiving lookup keys only
  const latinFolded =
    !lang || !ARABIC_SCRIPT_LANGS.has(lang)
      ? base
          .replace(/[ç]/g, 'c')
          .replace(/[êë]/g, 'e')
          .replace(/[îïı]/g, 'i')
          .replace(/[ôö]/g, 'o')
          .replace(/[ûü]/g, 'u')
          .replace(/[ş]/g, 's')
          .replace(/[ğ]/g, 'g')
          .replace(/[ł]/g, 'l')
          .replace(/[ř]/g, 'r')
      : base;

  return latinFolded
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

function normalizeLooseKey(input: string, lang?: string): string {
  let key = normalizeLookupKey(input, lang);
  if (!key) return '';
  if (lang === 'en') {
    key = expandEnglishContractions(key);
    key = key.replace(/['"`.,!?;:…\-—()]+/g, ' ');
  } else if (lang && ARABIC_SCRIPT_LANGS.has(lang)) {
    key = key
      .replace(/\u0695/g, 'ر')
      .replace(/\u06B5/g, 'ل')
      .replace(/\u0630/g, 'ڎ')
      .replace(/\u06A4/g, 'و')
      .replace(/['"`.,!?;:؛،؟…\-—()«»]+/g, ' ');
  } else {
    key = key.replace(/['"`.,!?;:؛،؟…\-—()«»]+/g, ' ');
  }
  return key.replace(/\s+/g, ' ').trim();
}

function normalizeSpacelessKey(input: string, lang?: string): string {
  return normalizeLooseKey(input, lang).replace(/\s+/g, '');
}

const ENGLISH_IRREGULAR_BASE: Record<string, string> = {
  went: 'go', gone: 'go', ran: 'run', wrote: 'write', written: 'write',
  spoke: 'speak', spoken: 'speak', broke: 'break', broken: 'break',
  chose: 'choose', chosen: 'choose', knew: 'know', known: 'know',
  saw: 'see', seen: 'see', took: 'take', taken: 'take',
  gave: 'give', given: 'give', made: 'make', said: 'say', told: 'tell',
  left: 'leave', kept: 'keep', slept: 'sleep', felt: 'feel',
  found: 'find', thought: 'think', bought: 'buy', brought: 'bring',
  caught: 'catch', taught: 'teach', held: 'hold', heard: 'hear',
  stood: 'stand', understood: 'understand', began: 'begin', begun: 'begin',
  forgot: 'forget', forgotten: 'forget', lost: 'lose', met: 'meet',
  paid: 'pay', sold: 'sell', sent: 'send', spent: 'spend',
  built: 'build', burnt: 'burn', learnt: 'learn', won: 'win',
  sat: 'sit', ate: 'eat', eaten: 'eat', drank: 'drink', drunk: 'drink',
  drove: 'drive', driven: 'drive', fell: 'fall', fallen: 'fall',
  flew: 'fly', flown: 'fly', grew: 'grow', grown: 'grow',
  hid: 'hide', hidden: 'hide', rode: 'ride', ridden: 'ride',
  rose: 'rise', risen: 'rise', stole: 'steal', stolen: 'steal',
  swam: 'swim', swum: 'swim', threw: 'throw', thrown: 'throw',
  woke: 'wake', woken: 'wake', wore: 'wear', worn: 'wear',
  children: 'child', men: 'man', women: 'woman', people: 'person',
  teeth: 'tooth', feet: 'foot', better: 'good', best: 'good',
  worse: 'bad', worst: 'bad',
};

function collapseDoubleConsonant(stem: string): string {
  if (stem.length >= 4 && stem[stem.length - 1] === stem[stem.length - 2] && /[bcdfgklmnprstz]/.test(stem[stem.length - 1])) {
    return stem.slice(0, -1);
  }
  return stem;
}

function stemToken(token: string, lang?: string): string {
  const t = token.trim().toLowerCase();
  if (!t || t.length < 3) return t;

  if (!lang || lang === 'en') {
    let w = ENGLISH_IRREGULAR_BASE[t] || t;
    if (w.length > 5 && w.endsWith('ly')) w = w.slice(0, -2);
    if (w.length > 5 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
    if (w.length > 5 && w.endsWith('ied')) return `${w.slice(0, -3)}y`;
    if (w.length > 5 && w.endsWith('ing')) {
      return collapseDoubleConsonant(w.slice(0, -3));
    }
    if (w.length > 4 && w.endsWith('ed')) {
      return collapseDoubleConsonant(w.slice(0, -2));
    }
    if (w.length > 4 && w.endsWith('es') && /(ches|shes|sses|xes|zes|ces|ges|ses|ves|des|tes|kes|les|mes|nes|pes|res)$/.test(w)) {
      const stripped = w.slice(0, -2);
      if (stripped.length >= 4 && /(ch|sh|ss|x|z)$/.test(stripped)) return stripped;
      return w.slice(0, -1).endsWith('e') ? w.slice(0, -2) : w.slice(0, -1);
    }
    if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) {
      w = w.slice(0, -1);
    }
    if (w.length > 4 && w.endsWith('e') && !/(ee|ie|oe|ue)$/.test(w)) {
      w = w.slice(0, -1);
    }
    return w;
  }

  if (ARABIC_SCRIPT_LANGS.has(lang)) {
    if (t.length >= 6 && t.endsWith('هکان')) return t.slice(0, -4);
    if (t.length >= 5 && (t.endsWith('هکه') || t.endsWith('هکا') || t.endsWith('هکی'))) return t.slice(0, -3);
    if (t.length >= 5 && t.endsWith('های')) return t.slice(0, -3);
    if (t.length >= 5 && (t.endsWith('ها') || t.endsWith('ان'))) return t.slice(0, -2);
    return t;
  }

  // Latin Kurdish / Zazaki / Turkish light suffix folding
  if (t.length >= 6 && (t.endsWith('an') || t.endsWith('en') || t.endsWith('in') || t.endsWith('la') || t.endsWith('da'))) {
    return t.slice(0, -2);
  }
  return t;
}

function tokenize(input: string, lang?: string): string[] {
  const norm = normalizeLookupKey(input, lang);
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

function parseCsvLine(line: string, delimiter: string): string[] {
  if (delimiter === '\t') {
    return line.split('\t');
  }
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function detectLanguageCodeFromHeader(header: string): string | null {
  const h = header.trim();
  if (!h) return null;
  const flores = FLORES_TAG_TO_LANG[h.toLowerCase()];
  if (flores) return flores;
  for (const alias of HEADER_LANG_ALIASES) {
    for (const pat of alias.patterns) {
      if (pat.test(h)) return alias.code;
    }
  }
  return null;
}

function guessLanguageFromSamples(samples: string[]): string | null {
  const joined = samples.slice(0, 60).join(' ');
  if (!joined.trim()) return null;
  const hasArabic = /[\u0600-\u06FF]/.test(joined);
  if (hasArabic) {
    if (/[\u068E\u0690\uFB86\u06CD\u06D0\u063D\u06CA\u06CB]/.test(joined)) return 'hac';
    if (/[\u06D5\u06C6\u06CE\u06B5\u0695]/.test(joined)) return 'ckb';
    if (/[\u06A9\u06AF\u067E\u0686\u0698]/.test(joined)) return 'fa';
    return 'ar';
  }
  if (/[êîûşç]/i.test(joined)) {
    if (/\b(ez|tu|ew|em|ji|li|bo|ku|heval|çawa)\b/i.test(joined)) return 'kmr';
    if (/\b(zaf|keye|xwu|ti|yew|nê|nî|şima)\b/i.test(joined)) return 'zza';
    return 'kmr';
  }
  if (/[ğışöü]/i.test(joined)) return 'tr';
  return 'en';
}

function detectDelimiter(content: string, fileName: string): '\t' | ',' {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.tsv')) return '\t';
  if (lower.endsWith('.csv')) return ',';
  const firstLines = content.split(/\r?\n/).slice(0, 5).filter(Boolean);
  const tabCount = firstLines.reduce((acc, l) => acc + (l.match(/\t/g)?.length || 0), 0);
  const commaCount = firstLines.reduce((acc, l) => acc + (l.match(/,/g)?.length || 0), 0);
  return tabCount >= commaCount ? '\t' : ',';
}

function pushUniqueAlt(arr: CorpusAlternative[], seen: Set<string>, item: CorpusAlternative, lang?: string): void {
  const key = normalizeLookupKey(item.text, lang);
  if (!key || seen.has(key)) return;
  seen.add(key);
  arr.push(item);
}

function sanitizeId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'dataset';
}

class UniversalCorpusEngine {
  private datasets: DatasetRecord[] = [];
  private rows: EntryRow[] = [];
  private rowsByDataset = new Map<string, EntryRow[]>();

  // Dynamic per-language indexes
  private exactIndex = new Map<string, Map<string, EntryRow[]>>();
  private looseIndex = new Map<string, Map<string, EntryRow[]>>();
  private spacelessIndex = new Map<string, Map<string, EntryRow[]>>();
  private phraseIndex = new Map<string, Map<string, EntryRow[]>>();
  private tokenIndex = new Map<string, Map<string, number[]>>();
  private stemIndex = new Map<string, Map<string, number[]>>();
  private tokenDocFreq = new Map<string, Map<string, number>>();
  private langRowCounts = new Map<string, number>();
  private langPairCounts = new Map<string, number>();

  private loaded = false;

  constructor() {
    this.ensureLoaded();
  }

  private ensureDir(): void {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    } catch {
      // ignore if read-only
    }
  }

  private ensureLoaded(): void {
    if (this.loaded) return;
    this.rebuildAll();
  }

  private resetIndexes(): void {
    this.datasets = [];
    this.rows = [];
    this.rowsByDataset.clear();
    this.exactIndex.clear();
    this.looseIndex.clear();
    this.spacelessIndex.clear();
    this.phraseIndex.clear();
    this.tokenIndex.clear();
    this.stemIndex.clear();
    this.tokenDocFreq.clear();
    this.langRowCounts.clear();
    this.langPairCounts.clear();
  }

  private getMap<T>(outer: Map<string, Map<string, T>>, lang: string): Map<string, T> {
    let inner = outer.get(lang);
    if (!inner) {
      inner = new Map<string, T>();
      outer.set(lang, inner);
    }
    return inner;
  }

  private pushRowToBucket(index: Map<string, EntryRow[]>, key: string, row: EntryRow, targetLangs: string[]): void {
    if (!key) return;
    const bucket = index.get(key);
    if (bucket) {
      const sameTexts = bucket.some((existing) =>
        targetLangs.every((l) => (existing.texts[l] || '') === (row.texts[l] || ''))
      );
      if (!sameTexts) bucket.push(row);
    } else {
      index.set(key, [row]);
    }
  }

  private indexRow(row: EntryRow): void {
    const rowIdx = this.rows.length;
    this.rows.push(row);

    const dsRows = this.rowsByDataset.get(row.datasetId);
    if (dsRows) dsRows.push(row);
    else this.rowsByDataset.set(row.datasetId, [row]);

    const langs = Object.keys(row.texts).filter((l) => Boolean(row.texts[l]));
    for (let i = 0; i < langs.length; i++) {
      for (let j = i + 1; j < langs.length; j++) {
        const pairKey = [langs[i], langs[j]].sort().join('|');
        this.langPairCounts.set(pairKey, (this.langPairCounts.get(pairKey) || 0) + 1);
      }
    }

    for (const lang of langs) {
      const text = row.texts[lang];
      if (!text) continue;

      const exactMap = this.getMap(this.exactIndex, lang);
      const exactKey = normalizeLookupKey(text, lang);
      this.pushRowToBucket(exactMap, exactKey, row, langs);

      const looseMap = this.getMap(this.looseIndex, lang);
      const looseKey = normalizeLooseKey(text, lang);
      if (looseKey && looseKey !== exactKey) {
        this.pushRowToBucket(looseMap, looseKey, row, langs);
      }

      if (ARABIC_SCRIPT_LANGS.has(lang)) {
        const noSpaceMap = this.getMap(this.spacelessIndex, lang);
        const noSpaceKey = normalizeSpacelessKey(text, lang);
        if (noSpaceKey.length >= 4) {
          this.pushRowToBucket(noSpaceMap, noSpaceKey, row, langs);
        }
      }

      // Index short phrases / expressions (<= 5 words, >= 4 chars) for sub-sentence matching
      const wordCount = exactKey.split(/\s+/).filter(Boolean).length;
      if (wordCount >= 1 && wordCount <= 5 && exactKey.length >= 4 && exactKey.length <= 48) {
        const phraseMap = this.getMap(this.phraseIndex, lang);
        this.pushRowToBucket(phraseMap, exactKey, row, langs);
      }

      // Index tokens, stems, and document frequency for vocabulary & grammar pattern retrieval
      if (text.length <= 400) {
        this.langRowCounts.set(lang, (this.langRowCounts.get(lang) || 0) + 1);
        const tokMap = this.getMap(this.tokenIndex, lang);
        const stemMap = this.getMap(this.stemIndex, lang);
        const dfMap = this.getMap(this.tokenDocFreq, lang);
        const tokens = tokenize(text, lang);
        const seenStems = new Set<string>();
        for (const tok of tokens) {
          dfMap.set(tok, (dfMap.get(tok) || 0) + 1);
          const list = tokMap.get(tok);
          if (list) {
            if (list.length < 2500) list.push(rowIdx);
          } else {
            tokMap.set(tok, [rowIdx]);
          }
          const st = stemToken(tok, lang);
          if (st && st.length >= 3 && !seenStems.has(st)) {
            seenStems.add(st);
            const sList = stemMap.get(st);
            if (sList) {
              if (sList.length < 3000) sList.push(rowIdx);
            } else {
              stemMap.set(st, [rowIdx]);
            }
          }
        }
      }
    }
  }

  private resolveBuiltInPath(spec: { relPath: string; distRelPath: string }): string | null {
    const candidates = [
      path.resolve(__dirname, '..', spec.relPath),
      path.resolve(process.cwd(), spec.relPath),
      path.resolve(__dirname, '..', spec.distRelPath),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
    return null;
  }

  private loadBuiltInHawramiPdf(): void {
    const datasetId = 'builtin-hawrami-pdf';
    const datasetName = 'Hawrami Reference Corpus (100 Sentences)';
    const varieties = new Set<string>();
    let count = 0;

    for (const item of HAWRAMI_CORPUS) {
      const en = (item.english || '').trim();
      const hac = (item.hawrami || '').trim();
      if (!en || !hac) continue;
      if (item.category) varieties.add(item.category);
      this.indexRow({
        datasetId,
        datasetName,
        isBuiltIn: true,
        texts: { en, hac },
        latin: (item.latin || '').trim(),
        variety: item.category || '',
        county: '',
        orthography: 'Hawrami',
        translator: '',
        note: `#${item.id}`,
        sourceRowIndex: count,
      });
      count++;
    }

    if (count > 0) {
      this.datasets.push({
        id: datasetId,
        name: datasetName,
        fileName: 'Self-introduction_and_basic_sentnces_Hawrami_b2e5f9f3.pdf',
        uploadedAt: 0,
        languages: ['en', 'hac'],
        pairCount: count,
        isBuiltIn: true,
        varieties: [...varieties],
        counties: [],
        orthographies: ['Hawrami'],
        columns: ['en', 'hac', 'latin', 'category'],
      });
    }
  }

  private loadBuiltInTsv(spec: BuiltInSpec): void {
    const filePath = this.resolveBuiltInPath(spec);
    if (!filePath) return;

    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const lines = raw.split(/\r?\n/);
      const varieties = new Set<string>();
      const counties = new Set<string>();
      const orthographies = new Set<string>();
      const langsSeen = new Set<string>();
      let count = 0;

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (!line) continue;
        const cols = line.split('\t');
        const texts: Record<string, string> = {};
        for (const [idxStr, lang] of Object.entries(spec.columnMap)) {
          const val = (cols[Number(idxStr)] || '').trim();
          if (val) {
            texts[lang] = val;
            langsSeen.add(lang);
          }
        }
        if (Object.keys(texts).length < 2) continue;

        const variety =
          (spec.metaMap.variety !== undefined ? (cols[spec.metaMap.variety] || '').trim() : '') ||
          spec.defaultVariety ||
          '';
        const county = spec.metaMap.county !== undefined ? (cols[spec.metaMap.county] || '').trim() : '';
        const orthography =
          (spec.metaMap.orthography !== undefined ? (cols[spec.metaMap.orthography] || '').trim() : '') ||
          spec.defaultOrthography ||
          '';
        const translator =
          spec.metaMap.translator !== undefined ? (cols[spec.metaMap.translator] || '').trim() : '';
        const note =
          spec.metaMap.note !== undefined ? (cols[spec.metaMap.note] || '').trim() : '';

        if (variety) varieties.add(variety);
        if (county) counties.add(county);
        if (orthography) orthographies.add(orthography);

        this.indexRow({
          datasetId: spec.id,
          datasetName: spec.name,
          isBuiltIn: true,
          texts,
          latin: '',
          variety,
          county,
          orthography,
          translator,
          note,
          sourceRowIndex: i,
        });
        count++;
      }

      if (count > 0) {
        const headerCols = (lines[0] || '')
          .split('\t')
          .map((h) => h.trim())
          .filter(Boolean);
        this.datasets.push({
          id: spec.id,
          name: spec.name,
          fileName: path.basename(spec.relPath),
          uploadedAt: 0,
          languages: [...langsSeen],
          pairCount: count,
          isBuiltIn: true,
          varieties: [...varieties].slice(0, 25),
          counties: [...counties].slice(0, 25),
          orthographies: [...orthographies].slice(0, 10),
          columns: headerCols,
        });
      }
    } catch (err) {
      console.error(`[UniversalCorpus] Failed to load built-in dataset ${spec.id}:`, err);
    }
  }

  private loadBuiltInJsonl(spec: BuiltInJsonlSpec): void {
    const filePath = this.resolveBuiltInPath(spec);
    if (!filePath) return;

    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const parsed = this.parseUploadedContent({
        fileName: `${path.basename(spec.relPath)}.jsonl`,
        content,
        name: spec.name,
        orthography: spec.defaultOrthography,
      });

      parsed.rows.forEach((r, idx) => {
        this.indexRow({
          datasetId: spec.id,
          datasetName: spec.name,
          isBuiltIn: true,
          texts: r.texts,
          latin: r.latin,
          variety: r.variety,
          county: r.county,
          orthography: r.orthography,
          translator: r.translator,
          note: r.note,
          sourceRowIndex: idx + 1,
        });
      });

      if (parsed.rows.length > 0) {
        this.datasets.push({
          id: spec.id,
          name: spec.name,
          fileName: path.basename(spec.relPath),
          uploadedAt: 0,
          languages: parsed.languages,
          pairCount: parsed.rows.length,
          isBuiltIn: true,
          varieties: parsed.varieties,
          counties: parsed.counties,
          orthographies: parsed.orthographies,
          columns: parsed.columns,
        });
      }
    } catch (err) {
      console.error(`[UniversalCorpus] Failed to load built-in JSONL dataset ${spec.id}:`, err);
    }
  }

  private parseUploadedContent(input: UploadDatasetInput): {
    rows: Array<{
      texts: Record<string, string>;
      latin: string;
      variety: string;
      county: string;
      orthography: string;
      translator: string;
      note: string;
    }>;
    languages: string[];
    columns: string[];
    varieties: string[];
    counties: string[];
    orthographies: string[];
  } {
    const raw = input.content.replace(/^\uFEFF/, '');
    const lowerName = input.fileName.toLowerCase();
    const outRows: Array<{
      texts: Record<string, string>;
      latin: string;
      variety: string;
      county: string;
      orthography: string;
      translator: string;
      note: string;
    }> = [];
    const langsSeen = new Set<string>();
    const varieties = new Set<string>();
    const counties = new Set<string>();
    const orthographies = new Set<string>();
    let columns: string[] = [];

    const sourceHint =
      input.sourceLangHint && SUPPORTED_LANG_SET.has(input.sourceLangHint) ? input.sourceLangHint : '';
    const targetHint =
      input.targetLangHint && SUPPORTED_LANG_SET.has(input.targetLangHint) ? input.targetLangHint : '';

    const trimmedRaw = raw.trim();
    const isJsonl =
      lowerName.endsWith('.jsonl') ||
      lowerName.endsWith('.ndjson') ||
      (trimmedRaw.startsWith('{') && trimmedRaw.includes('\n') && (() => {
        const lines = trimmedRaw.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) return false;
        try {
          JSON.parse(lines[0]);
          JSON.parse(lines[1]);
          return true;
        } catch {
          return false;
        }
      })());

    if (isJsonl || lowerName.endsWith('.json') || trimmedRaw.startsWith('[') || trimmedRaw.startsWith('{')) {
      let arr: Array<Record<string, unknown>> = [];
      if (isJsonl) {
        const lines = trimmedRaw.split(/\r?\n/).filter((l) => l.trim().length > 0);
        for (const line of lines) {
          const item = JSON.parse(line);
          if (item && typeof item === 'object' && !Array.isArray(item)) {
            const obj = item as Record<string, unknown>;
            if (obj.translation && typeof obj.translation === 'object' && !Array.isArray(obj.translation)) {
              arr.push({ ...obj, ...(obj.translation as Record<string, unknown>) });
            } else {
              arr.push(obj);
            }
          }
        }
      } else {
        const parsed = JSON.parse(raw);
        const rawArr: unknown[] = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.rows)
          ? parsed.rows
          : Array.isArray(parsed?.entries)
          ? parsed.entries
          : Array.isArray(parsed?.data)
          ? parsed.data
          : [];
        arr = rawArr
          .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
          .map((obj) => {
            if (obj.translation && typeof obj.translation === 'object' && !Array.isArray(obj.translation)) {
              return { ...obj, ...(obj.translation as Record<string, unknown>) };
            }
            return obj;
          });
      }
      if (!Array.isArray(arr) || arr.length === 0) {
        throw new Error('JSON dataset must contain a non-empty array of translation objects.');
      }
      const keySet = new Set<string>();
      for (const item of arr.slice(0, 50)) {
        if (item && typeof item === 'object') {
          Object.keys(item).forEach((k) => keySet.add(k));
        }
      }
      columns = [...keySet];

      const colLangMap: Record<string, string> = {};
      const ambiguousCols: string[] = [];
      for (const col of columns) {
        const lower = col.toLowerCase();
        if (['translation', 'variety', 'dialect', 'county', 'city', 'region', 'orthography', 'script', 'translator', 'note', 'notes', 'latin', 'romanization', 'transliteration', 'id'].includes(lower)) {
          if (lower === 'translation' && Object.keys(colLangMap).length === 0 && !columns.some((c) => Boolean(detectLanguageCodeFromHeader(c)))) {
            ambiguousCols.push(col);
          }
          continue;
        }
        const detected = detectLanguageCodeFromHeader(col);
        if (detected) {
          colLangMap[col] = detected;
        } else if (['target', 'source', 'text', 'sentence'].includes(lower)) {
          ambiguousCols.push(col);
        }
      }

      for (const col of ambiguousCols) {
        const lower = col.toLowerCase();
        if ((lower === 'translation' || lower === 'target') && targetHint) {
          colLangMap[col] = targetHint;
        } else if (lower === 'source' && sourceHint) {
          colLangMap[col] = sourceHint;
        } else {
          const samples = arr
            .slice(0, 60)
            .map((r: Record<string, unknown>) => String(r?.[col] || ''))
            .filter(Boolean);
          const guessed = guessLanguageFromSamples(samples);
          if (guessed) colLangMap[col] = guessed;
        }
      }

      for (const item of arr) {
        if (!item || typeof item !== 'object') continue;
        const obj = item as Record<string, unknown>;
        const texts: Record<string, string> = {};
        for (const [col, lang] of Object.entries(colLangMap)) {
          const val = String(obj[col] ?? '').trim();
          if (val) {
            texts[lang] = val;
            langsSeen.add(lang);
          }
        }
        if (Object.keys(texts).length < 2) continue;
        const variety = String(obj.variety ?? obj.dialect ?? input.variety ?? '').trim();
        const county = String(obj.county ?? obj.city ?? obj.region ?? input.county ?? '').trim();
        const orthography = String(obj.orthography ?? obj.script ?? input.orthography ?? '').trim();
        const translator = String(obj.translator ?? '').trim();
        const latin = String(obj.latin ?? obj.romanization ?? obj.transliteration ?? '').trim();
        const note = String(obj.note ?? obj.notes ?? '').trim();
        if (variety) varieties.add(variety);
        if (county) counties.add(county);
        if (orthography) orthographies.add(orthography);
        outRows.push({ texts, latin, variety, county, orthography, translator, note });
      }
    } else {
      const delimiter = detectDelimiter(raw, input.fileName);
      const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        throw new Error('Dataset file must contain at least a header row and one translation row.');
      }

      const firstCols = parseCsvLine(lines[0], delimiter).map((c) => c.trim());
      const headerHasKnownLang = firstCols.some(
        (c) => Boolean(detectLanguageCodeFromHeader(c)) || /^(translation|target|source|variety|dialect|county|orthography|translator|latin|note)$/i.test(c)
      );
      const startIdx = headerHasKnownLang ? 1 : 0;
      columns = headerHasKnownLang ? firstCols.filter(Boolean) : firstCols.map((_, idx) => `col_${idx + 1}`);

      const colLangMap: Record<number, string> = {};
      let varietyIdx = -1;
      let countyIdx = -1;
      let orthographyIdx = -1;
      let translatorIdx = -1;
      let latinIdx = -1;
      let noteIdx = -1;
      const ambiguousIndices: number[] = [];

      if (headerHasKnownLang) {
        for (let i = 0; i < firstCols.length; i++) {
          const h = firstCols[i].trim();
          const lower = h.toLowerCase();
          if (!h || /^\d+$/.test(h)) continue;
          if (/^(variety|dialect)/i.test(lower)) { varietyIdx = i; continue; }
          if (/^(county|city|region)/i.test(lower)) { countyIdx = i; continue; }
          if (/^(orthography|script|writing)/i.test(lower)) { orthographyIdx = i; continue; }
          if (/^(translator|author|contributor)/i.test(lower)) { translatorIdx = i; continue; }
          if (/^(latin|romanization|transliteration)/i.test(lower)) { latinIdx = i; continue; }
          if (/^(note|notes|comment)/i.test(lower)) { noteIdx = i; continue; }

          const detected = detectLanguageCodeFromHeader(h);
          if (detected) {
            colLangMap[i] = detected;
          } else if (/^(translation|target|source|text|sentence)/i.test(lower)) {
            ambiguousIndices.push(i);
          }
        }
      } else {
        // Headerless fallback: treat first 2-3 columns as language columns
        const maxLangCols = Math.min(3, firstCols.length);
        for (let i = 0; i < maxLangCols; i++) {
          ambiguousIndices.push(i);
        }
      }

      const assignedLangs = new Set(Object.values(colLangMap));
      for (let k = 0; k < ambiguousIndices.length; k++) {
        const colIdx = ambiguousIndices[k];
        const lower = headerHasKnownLang ? (firstCols[colIdx] || '').toLowerCase() : '';
        if ((/translation|target/.test(lower) || (!headerHasKnownLang && k === ambiguousIndices.length - 1)) && targetHint && !assignedLangs.has(targetHint)) {
          colLangMap[colIdx] = targetHint;
          assignedLangs.add(targetHint);
        } else if ((/source/.test(lower) || (!headerHasKnownLang && k === 0)) && sourceHint && !assignedLangs.has(sourceHint)) {
          colLangMap[colIdx] = sourceHint;
          assignedLangs.add(sourceHint);
        } else {
          const samples: string[] = [];
          for (let r = startIdx; r < Math.min(lines.length, startIdx + 60); r++) {
            const val = (parseCsvLine(lines[r], delimiter)[colIdx] || '').trim();
            if (val) samples.push(val);
          }
          const guessed = guessLanguageFromSamples(samples);
          if (guessed && !assignedLangs.has(guessed)) {
            colLangMap[colIdx] = guessed;
            assignedLangs.add(guessed);
          } else if (targetHint && !assignedLangs.has(targetHint)) {
            colLangMap[colIdx] = targetHint;
            assignedLangs.add(targetHint);
          }
        }
      }

      if (Object.keys(colLangMap).length < 2) {
        throw new Error('Could not identify at least two language columns. Please select source and target languages when uploading.');
      }

      for (let r = startIdx; r < lines.length; r++) {
        const cols = parseCsvLine(lines[r], delimiter);
        const texts: Record<string, string> = {};
        for (const [idxStr, lang] of Object.entries(colLangMap)) {
          const val = (cols[Number(idxStr)] || '').trim();
          if (val) {
            texts[lang] = val;
            langsSeen.add(lang);
          }
        }
        if (Object.keys(texts).length < 2) continue;
        const variety = (varietyIdx >= 0 ? (cols[varietyIdx] || '').trim() : '') || (input.variety || '').trim();
        const county = (countyIdx >= 0 ? (cols[countyIdx] || '').trim() : '') || (input.county || '').trim();
        const orthography =
          (orthographyIdx >= 0 ? (cols[orthographyIdx] || '').trim() : '') || (input.orthography || '').trim();
        const translator = translatorIdx >= 0 ? (cols[translatorIdx] || '').trim() : '';
        const latin = latinIdx >= 0 ? (cols[latinIdx] || '').trim() : '';
        const note = noteIdx >= 0 ? (cols[noteIdx] || '').trim() : '';
        if (variety) varieties.add(variety);
        if (county) counties.add(county);
        if (orthography) orthographies.add(orthography);
        outRows.push({ texts, latin, variety, county, orthography, translator, note });
      }
    }

    if (outRows.length === 0) {
      throw new Error('No valid parallel translation pairs were found in the uploaded file.');
    }

    return {
      rows: outRows,
      languages: [...langsSeen],
      columns,
      varieties: [...varieties].slice(0, 25),
      counties: [...counties].slice(0, 25),
      orthographies: [...orthographies].slice(0, 10),
    };
  }

  private readRegistry(): StoredRegistryEntry[] {
    try {
      if (!fs.existsSync(REGISTRY_PATH)) return [];
      const raw = fs.readFileSync(REGISTRY_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private writeRegistry(entries: StoredRegistryEntry[]): void {
    this.ensureDir();
    fs.writeFileSync(REGISTRY_PATH, JSON.stringify(entries, null, 2), 'utf8');
  }

  private loadUploadedEntry(entry: StoredRegistryEntry): void {
    const safeStored = path.basename(entry.storedFile);
    const fullPath = path.join(DATA_DIR, safeStored);
    if (!fs.existsSync(fullPath)) return;
    try {
      const content = fs.readFileSync(fullPath, 'utf8');
      const parsed = this.parseUploadedContent({
        fileName: entry.fileName,
        content,
        name: entry.name,
        sourceLangHint: entry.sourceLangHint,
        targetLangHint: entry.targetLangHint,
        variety: entry.variety,
        county: entry.county,
        orthography: entry.orthography,
      });
      parsed.rows.forEach((r, idx) => {
        this.indexRow({
          datasetId: entry.id,
          datasetName: entry.name,
          isBuiltIn: false,
          texts: r.texts,
          latin: r.latin,
          variety: r.variety,
          county: r.county,
          orthography: r.orthography,
          translator: r.translator,
          note: r.note,
          sourceRowIndex: idx + 1,
        });
      });
      this.datasets.push({
        id: entry.id,
        name: entry.name,
        fileName: entry.fileName,
        uploadedAt: entry.uploadedAt,
        languages: parsed.languages,
        pairCount: parsed.rows.length,
        isBuiltIn: false,
        varieties: parsed.varieties,
        counties: parsed.counties,
        orthographies: parsed.orthographies,
        columns: parsed.columns,
      });
    } catch (err) {
      console.error(`[UniversalCorpus] Failed to load uploaded dataset ${entry.id}:`, err);
    }
  }

  public rebuildAll(): void {
    this.resetIndexes();
    this.loadBuiltInHawramiPdf();
    for (const spec of BUILTIN_TSV_SPECS) {
      this.loadBuiltInTsv(spec);
    }
    for (const spec of BUILTIN_JSONL_SPECS) {
      this.loadBuiltInJsonl(spec);
    }
    const registry = this.readRegistry();
    for (const entry of registry) {
      this.loadUploadedEntry(entry);
    }
    this.loaded = true;
    console.log(
      `[UniversalCorpus] Ready: ${this.datasets.length} datasets, ${this.rows.length.toLocaleString()} indexed multilingual rows.`
    );
  }

  public addUploadedDataset(input: UploadDatasetInput): DatasetRecord {
    this.ensureLoaded();
    const fileName = (input.fileName || 'dataset.tsv').trim().slice(0, 120);
    if (!input.content || typeof input.content !== 'string') {
      throw new Error('Uploaded file content is empty.');
    }

    const parsed = this.parseUploadedContent({ ...input, fileName });
    const baseName =
      (input.name || '').trim() ||
      path.basename(fileName, path.extname(fileName)).replace(/[_-]+/g, ' ').trim() ||
      'Uploaded dataset';
    const id = `custom-${sanitizeId(baseName)}-${crypto.randomBytes(4).toString('hex')}`;
    const ext = fileName.toLowerCase().endsWith('.jsonl')
      ? '.jsonl'
      : fileName.toLowerCase().endsWith('.json')
      ? '.json'
      : fileName.toLowerCase().endsWith('.csv')
      ? '.csv'
      : '.tsv';
    const storedFile = `${id}${ext}`;

    this.ensureDir();
    fs.writeFileSync(path.join(DATA_DIR, storedFile), input.content, 'utf8');

    const registryEntry: StoredRegistryEntry = {
      id,
      name: baseName,
      fileName,
      storedFile,
      uploadedAt: Date.now(),
      sourceLangHint: input.sourceLangHint || undefined,
      targetLangHint: input.targetLangHint || undefined,
      variety: input.variety || undefined,
      county: input.county || undefined,
      orthography: input.orthography || undefined,
    };

    const registry = this.readRegistry();
    registry.push(registryEntry);
    this.writeRegistry(registry);

    // Immediately index into live memory without restarting server
    this.loadUploadedEntry(registryEntry);

    const added = this.datasets.find((d) => d.id === id);
    if (!added) {
      throw new Error('Dataset was saved but could not be indexed.');
    }
    return added;
  }

  public removeUploadedDataset(id: string): boolean {
    this.ensureLoaded();
    const ds = this.datasets.find((d) => d.id === id);
    if (!ds || ds.isBuiltIn) return false;

    const registry = this.readRegistry();
    const entry = registry.find((r) => r.id === id);
    if (entry) {
      const safeStored = path.basename(entry.storedFile);
      const fullPath = path.join(DATA_DIR, safeStored);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch {
          // ignore
        }
      }
    }
    const nextRegistry = registry.filter((r) => r.id !== id);
    this.writeRegistry(nextRegistry);
    this.rebuildAll();
    return true;
  }

  public getDatasets(): DatasetRecord[] {
    this.ensureLoaded();
    return [...this.datasets];
  }

  public getTotalRowCount(): number {
    this.ensureLoaded();
    return this.rows.length;
  }

  public getDatasetSize(id: string): number {
    this.ensureLoaded();
    return this.rowsByDataset.get(id)?.length || 0;
  }

  public getCoverageByLanguage(): Record<string, number> {
    this.ensureLoaded();
    const out: Record<string, number> = {};
    for (const code of SUPPORTED_LANG_CODES) {
      const exact = this.exactIndex.get(code);
      if (exact && exact.size > 0) {
        out[code] = exact.size;
      }
    }
    return out;
  }

  public getLanguageDatasets(lang: string): DatasetRecord[] {
    this.ensureLoaded();
    return this.datasets.filter((d) => d.languages.includes(lang));
  }

  public hasTargetData(lang: string): boolean {
    this.ensureLoaded();
    const map = this.exactIndex.get(lang);
    return Boolean(map && map.size > 0);
  }

  /**
   * Returns all other languages that share dataset rows with `targetLang`,
   * ordered by number of parallel pairs (highest coverage first).
   */
  public getBridgeLanguagesForTarget(targetLang: string): string[] {
    this.ensureLoaded();
    const counts: Array<{ lang: string; count: number }> = [];
    for (const code of SUPPORTED_LANG_CODES) {
      if (code === targetLang) continue;
      const pairKey = [code, targetLang].sort().join('|');
      const count = this.langPairCounts.get(pairKey) || 0;
      if (count > 0) counts.push({ lang: code, count });
    }
    counts.sort((a, b) => b.count - a.count);
    return counts.map((c) => c.lang);
  }

  private lookupRowsInLang(text: string, lang: string): EntryRow[] {
    const exactMap = this.exactIndex.get(lang);
    if (exactMap) {
      const key = normalizeLookupKey(text, lang);
      const exact = exactMap.get(key);
      if (exact && exact.length > 0) return exact;
    }

    const looseMap = this.looseIndex.get(lang);
    if (looseMap) {
      const looseKey = normalizeLooseKey(text, lang);
      const loose = looseMap.get(looseKey);
      if (loose && loose.length > 0) return loose;
    }

    if (ARABIC_SCRIPT_LANGS.has(lang)) {
      const noSpaceMap = this.spacelessIndex.get(lang);
      if (noSpaceMap) {
        const noSpace = normalizeSpacelessKey(text, lang);
        if (noSpace.length >= 4) {
          const hit = noSpaceMap.get(noSpace);
          if (hit && hit.length > 0) return hit;
        }
      }
    }

    return [];
  }

  private buildMatchFromRows(
    rows: EntryRow[],
    targetLang: string,
    matchType: 'exact-direct' | 'exact-bridge',
    bridgeLanguage?: string
  ): CorpusMatchResult | null {
    const eligible = rows.filter((r) => Boolean(r.texts[targetLang]));
    if (eligible.length === 0) return null;

    // Prefer user-uploaded custom datasets first, then user-verified grammar/glossary built-ins, while keeping all variants as alternatives
    const PRIORITY_BUILTINS: Record<string, number> = {
      'builtin-hawrami-grammar-rules': 3,
      'builtin-hawrami-verified-glossary': 2,
      'builtin-hawrami-sentences-28': 1,
    };
    const ordered = [...eligible].sort((a, b) => {
      if (a.isBuiltIn !== b.isBuiltIn) return a.isBuiltIn ? 1 : -1;
      const pa = PRIORITY_BUILTINS[a.datasetId] || 0;
      const pb = PRIORITY_BUILTINS[b.datasetId] || 0;
      if (pa !== pb) return pb - pa;
      if (Boolean(a.latin) !== Boolean(b.latin)) return a.latin ? -1 : 1;
      return 0;
    });

    const primary = ordered[0];
    const primaryText = primary.texts[targetLang];
    if (!primaryText) return null;

    const varieties: string[] = [];
    const counties: string[] = [];
    const datasetIds: string[] = [];
    const datasetNames: string[] = [];
    const alternatives: CorpusAlternative[] = [];
    const seenAlt = new Set<string>([normalizeLookupKey(primaryText, targetLang)]);

    for (const r of ordered) {
      if (r.variety && !varieties.includes(r.variety)) varieties.push(r.variety);
      if (r.county && !counties.includes(r.county)) counties.push(r.county);
      if (!datasetIds.includes(r.datasetId)) datasetIds.push(r.datasetId);
      if (!datasetNames.includes(r.datasetName)) datasetNames.push(r.datasetName);
      const altText = r.texts[targetLang];
      if (altText && alternatives.length < 6) {
        pushUniqueAlt(
          alternatives,
          seenAlt,
          {
            text: altText,
            latinPronunciation: r.latin || '',
            register: r.variety || LANG_DISPLAY_NAMES[targetLang] || targetLang,
            note: [r.variety, r.county].filter(Boolean).join(' · ') || r.datasetName,
          },
          targetLang
        );
      }
    }

    const targetName = LANG_DISPLAY_NAMES[targetLang] || targetLang;
    const metaLabel = [varieties.slice(0, 3).join(', '), counties.slice(0, 2).join(', ')].filter(Boolean).join(' · ');
    const note = metaLabel
      ? `Verified match from Kurdish Language ${targetName} dataset (${metaLabel}).`
      : `Verified match from Kurdish Language ${targetName} dataset.`;

    return {
      translation: primaryText,
      latinScript: primary.latin || '',
      latinPronunciation: primary.latin || '',
      alternatives,
      varieties,
      counties,
      datasetIds,
      datasetNames,
      matchCount: 1,
      matchType,
      bridgeLanguage,
      note,
    };
  }

  /**
   * Priority 1: Direct exact sentence (or multi-sentence) match from sourceLang to targetLang.
   */
  public findDirectExactMatch(text: string, sourceLang: string, targetLang: string): CorpusMatchResult | null {
    this.ensureLoaded();
    const trimmed = text.trim();
    if (!trimmed || sourceLang === targetLang) return null;

    // 1a. Full-string direct match
    const directRows = this.lookupRowsInLang(trimmed, sourceLang);
    const built = this.buildMatchFromRows(directRows, targetLang, 'exact-direct');
    if (built) return built;

    // 1b. Multi-sentence / multi-line exact match (only if EVERY non-empty sentence matches)
    const lines = trimmed.split(/\r?\n/);
    const outLines: string[] = [];
    const varieties: string[] = [];
    const counties: string[] = [];
    const datasetIds: string[] = [];
    const datasetNames: string[] = [];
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
        const hitRows = this.lookupRowsInLang(sent, sourceLang).filter((r) => Boolean(r.texts[targetLang]));
        if (hitRows.length === 0) return null;
        const first = hitRows[0];
        translatedSentences.push(first.texts[targetLang]);
        matchCount++;
        if (first.variety && !varieties.includes(first.variety)) varieties.push(first.variety);
        if (first.county && !counties.includes(first.county)) counties.push(first.county);
        if (!datasetIds.includes(first.datasetId)) datasetIds.push(first.datasetId);
        if (!datasetNames.includes(first.datasetName)) datasetNames.push(first.datasetName);
      }
      outLines.push(translatedSentences.join(' '));
    }

    if (matchCount === 0) return null;
    const targetName = LANG_DISPLAY_NAMES[targetLang] || targetLang;
    const metaLabel = [varieties.slice(0, 3).join(', '), counties.slice(0, 2).join(', ')].filter(Boolean).join(' · ');
    return {
      translation: outLines.join('\n'),
      latinScript: '',
      latinPronunciation: '',
      alternatives: [],
      varieties,
      counties,
      datasetIds,
      datasetNames,
      matchCount,
      matchType: 'exact-multi',
      note: metaLabel
        ? `Verified match from Kurdish Language ${targetName} dataset (${matchCount} sentences · ${metaLabel}).`
        : `Verified match from Kurdish Language ${targetName} dataset (${matchCount} sentences).`,
    };
  }

  /**
   * Priority 2: Cross-dataset exact match through ANY shared intermediate language
   * (e.g. Persian, English, Kurmanji, Sorani, etc. — never forces English when another shared bridge exists).
   */
  public findCrossDatasetExactMatch(
    text: string,
    sourceLang: string,
    targetLang: string
  ): { match: CorpusMatchResult; sharedTexts: Record<string, string> } | null {
    this.ensureLoaded();
    const trimmed = text.trim();
    if (!trimmed || sourceLang === targetLang) return null;

    const srcRows = this.lookupRowsInLang(trimmed, sourceLang);
    if (srcRows.length === 0) return null;

    // Collect every known parallel text from the source datasets
    const sharedTexts: Record<string, string> = {};
    for (const r of srcRows) {
      for (const [lang, val] of Object.entries(r.texts)) {
        if (lang !== sourceLang && lang !== targetLang && val && !sharedTexts[lang]) {
          sharedTexts[lang] = val;
        }
      }
    }

    // Try direct match through ANY shared bridge language present in the target language's datasets
    const preferredBridges = this.getBridgeLanguagesForTarget(targetLang);
    const orderedShared = [
      ...preferredBridges.filter((l) => Boolean(sharedTexts[l])),
      ...Object.keys(sharedTexts).filter((l) => !preferredBridges.includes(l)),
    ];

    for (const bridgeLang of orderedShared) {
      const bridgeText = sharedTexts[bridgeLang];
      const candidateRows = this.lookupRowsInLang(bridgeText, bridgeLang);
      const match = this.buildMatchFromRows(candidateRows, targetLang, 'exact-bridge', bridgeLang);
      if (match) {
        return { match, sharedTexts };
      }
    }

    return null;
  }

  /**
   * Collects verified parallel meanings in other languages for a source text (used to guide AI generation
   * when translating OUT of a corpus language into any non-corpus language like Sorani, Arabic, Turkish).
   */
  public lookupSourceMeanings(text: string, sourceLang: string): Record<string, string> {
    this.ensureLoaded();
    const rows = this.lookupRowsInLang(text.trim(), sourceLang);
    const out: Record<string, string> = {};
    for (const r of rows) {
      for (const [lang, val] of Object.entries(r.texts)) {
        if (lang !== sourceLang && val && !out[lang]) {
          out[lang] = val;
        }
      }
    }
    return out;
  }

  /**
   * Auto-detects the source language if the exact input exists in any dataset that also supports targetLang
   * (or any dataset at all for cross-dataset bridging).
   */
  public detectSourceExactMatch(
    text: string,
    targetLang: string
  ): { detectedLang: string; match: CorpusMatchResult } | null {
    this.ensureLoaded();
    const trimmed = text.trim();
    if (!trimmed) return null;

    // 1. Prefer direct matches into targetLang
    for (const code of SUPPORTED_LANG_CODES) {
      if (code === targetLang) continue;
      const hit = this.findDirectExactMatch(trimmed, code, targetLang);
      if (hit) return { detectedLang: code, match: hit };
    }

    // 2. Fallback to cross-dataset exact matches
    for (const code of SUPPORTED_LANG_CODES) {
      if (code === targetLang) continue;
      const cross = this.findCrossDatasetExactMatch(trimmed, code, targetLang);
      if (cross) return { detectedLang: code, match: cross.match };
    }
    return null;
  }

  /**
   * Priority 3: Matches short verified phrases or expressions from targetLang's datasets
   * that appear cleanly inside the user's text or semantic bridge text.
   */
  public findPhraseMatches(queryText: string, queryLang: string, targetLang: string, limit = 4): PhraseMatch[] {
    this.ensureLoaded();
    if (limit <= 0 || !this.hasTargetData(targetLang)) return [];
    const normQuery = normalizeLookupKey(queryText, queryLang);
    if (!normQuery || normQuery.length < 4) return [];

    const phraseMap = this.phraseIndex.get(queryLang);
    if (!phraseMap || phraseMap.size === 0) return [];

    const paddedQuery = ` ${normQuery} `;
    const tokens = normQuery.split(/\s+/).filter(Boolean);
    const hits: Array<{ match: PhraseMatch; len: number }> = [];
    const seen = new Set<string>();

    // Check n-grams (length 5 down to 2 words) in O(n) lookups instead of scanning all entries
    const maxN = Math.min(5, tokens.length);
    for (let n = maxN; n >= 2; n--) {
      for (let i = 0; i <= tokens.length - n; i++) {
        const gram = tokens.slice(i, i + n).join(' ');
        if (gram.length < 4 || gram === normQuery) continue;
        if (!paddedQuery.includes(` ${gram} `)) continue;
        const rows = phraseMap.get(gram);
        if (!rows || rows.length === 0) continue;
        const eligibleRows = rows.filter((r) => Boolean(r.texts[targetLang]));
        if (eligibleRows.length === 0) continue;
        const eligible = eligibleRows.find((r) => !r.isBuiltIn) || eligibleRows[0];
        const targetText = eligible.texts[targetLang];
        const dedupKey = `${gram}|${normalizeLookupKey(targetText, targetLang)}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        hits.push({
          match: {
            sourceText: eligible.texts[queryLang],
            targetText,
            sourceLang: queryLang,
            targetLang,
            variety: eligible.variety,
            datasetName: eligible.datasetName,
          },
          len: gram.length,
        });
      }
    }

    return hits
      .sort((a, b) => b.len - a.len)
      .slice(0, limit)
      .map((h) => h.match);
  }

  /**
   * Priority 3b: Derives single-word and inflected-stem vocabulary candidates directly
   * from parallel sentences in targetLang's datasets using specificity-weighted co-occurrence.
   * Works dynamically for every built-in and uploaded dataset in every language.
   */
  public findWordAlignmentHints(
    queryText: string,
    queryLang: string,
    targetLang: string,
    maxWords = 8
  ): CorpusWordHint[] {
    this.ensureLoaded();
    if (maxWords <= 0 || !this.hasTargetData(targetLang)) return [];

    const tokMap = this.tokenIndex.get(queryLang);
    const stemMap = this.stemIndex.get(queryLang);
    const tgtDfMap = this.tokenDocFreq.get(targetLang);
    const totalTgtRows = Math.max(1, this.langRowCounts.get(targetLang) || 1);
    if ((!tokMap && !stemMap) || !tgtDfMap) return [];

    const queryTokens = tokenize(queryText, queryLang).slice(0, maxWords);
    const hints: CorpusWordHint[] = [];

    for (const qTok of queryTokens) {
      const qStem = stemToken(qTok, queryLang);
      const matchedRows = new Map<number, number>(); // rowIdx -> matchWeight (exact > stem)

      const exactHits = tokMap?.get(qTok) || [];
      for (const idx of exactHits) {
        const row = this.rows[idx];
        if (!row.texts[targetLang] || !row.texts[queryLang]) continue;
        matchedRows.set(idx, 1.5);
      }

      if (qStem && qStem.length >= 3) {
        const stemHits = stemMap?.get(qStem) || [];
        for (const idx of stemHits) {
          if (matchedRows.has(idx)) continue;
          const row = this.rows[idx];
          if (!row.texts[targetLang] || !row.texts[queryLang]) continue;
          matchedRows.set(idx, 1.0);
        }
      }

      const rowCount = matchedRows.size;
      if (rowCount === 0) continue;

      // Count target token occurrences across matched rows (with normalized form & original surface form)
      const normCounts = new Map<string, { count: number; weighted: number; surfaces: Map<string, number>; varieties: Set<string> }>();

      for (const [idx, w] of matchedRows.entries()) {
        const row = this.rows[idx];
        const rawTgt = row.texts[targetLang] || '';
        const rawParts = rawTgt.split(/[\s.,!?;:؛،؟…\-—()"'/«»]+/).filter(Boolean);
        const seenInRow = new Set<string>();
        for (const surf of rawParts) {
          const norm = normalizeLookupKey(surf, targetLang);
          if (!norm || norm.length < 2 || STOP_WORDS.has(norm)) continue;
          if (seenInRow.has(norm)) continue;
          seenInRow.add(norm);
          let entry = normCounts.get(norm);
          if (!entry) {
            entry = { count: 0, weighted: 0, surfaces: new Map(), varieties: new Set() };
            normCounts.set(norm, entry);
          }
          entry.count++;
          entry.weighted += w;
          entry.surfaces.set(surf, (entry.surfaces.get(surf) || 0) + 1);
          if (row.variety) entry.varieties.add(row.variety);
        }
      }

      // Light prefix-root boost for clitic/agglutinative target tokens (e.g., قەرارشدا / قەرارمدا -> قەرار)
      const rootBoost = new Map<string, { count: number; varieties: Set<string>; surface: string }>();
      for (const [norm, entry] of normCounts.entries()) {
        if (norm.length < 4) continue;
        // Pick the most frequent original surface form
        let bestSurf = norm;
        let bestFreq = 0;
        for (const [s, f] of entry.surfaces.entries()) {
          if (f > bestFreq) {
            bestFreq = f;
            bestSurf = s;
          }
        }
        const shortRoot = norm.length >= 4 && norm.length <= 6 ? norm : '';
        if (shortRoot && !rootBoost.has(shortRoot)) {
          rootBoost.set(shortRoot, { count: 0, varieties: new Set(), surface: bestSurf });
        }
      }

      // Aggregate clitic-extended forms sharing a >= 4 char stem present in the matched rows
      const prefixGroups = new Map<string, { count: number; weighted: number; dfApprox: number; bestSurf: string; varieties: Set<string>; matchTokens: Set<string> }>();
      for (const [norm, entry] of normCounts.entries()) {
        let matchedPrefix = norm;
        if (ARABIC_SCRIPT_LANGS.has(targetLang) && norm.length >= 5) {
          const pref4 = norm.slice(0, 4);
          const pref5 = norm.length >= 6 ? norm.slice(0, 5) : '';
          if (pref5 && (normCounts.has(pref5) || rootBoost.has(pref5))) {
            matchedPrefix = pref5;
          } else if (normCounts.has(pref4)) {
            matchedPrefix = pref4;
          }
        }

        let bestSurf = norm;
        let bestFreq = 0;
        for (const [s, f] of entry.surfaces.entries()) {
          if (f > bestFreq) {
            bestFreq = f;
            bestSurf = s;
          }
        }

        let grp = prefixGroups.get(matchedPrefix);
        if (!grp) {
          grp = {
            count: 0,
            weighted: 0,
            dfApprox: tgtDfMap.get(matchedPrefix) || 0,
            bestSurf: matchedPrefix === norm ? bestSurf : bestSurf,
            varieties: new Set(),
            matchTokens: new Set(),
          };
          prefixGroups.set(matchedPrefix, grp);
        }
        grp.count += entry.count;
        grp.weighted += entry.weighted;
        grp.dfApprox = Math.max(grp.dfApprox, tgtDfMap.get(norm) || 0);
        grp.matchTokens.add(norm);
        if (matchedPrefix === norm) grp.bestSurf = bestSurf;
        for (const v of entry.varieties) grp.varieties.add(v);
      }

      const scored: Array<{ word: string; count: number; score: number; varieties: string[]; matchTokens: Set<string> }> = [];
      for (const grp of prefixGroups.values()) {
        const minCount = rowCount <= 3 ? 1 : 2;
        if (grp.count < minCount) continue;
        // Skip ultra-common function words unless this is a tiny exact dictionary hit
        const bgProb = (grp.dfApprox + 1) / (totalTgtRows + 20);
        if (bgProb > 0.14 && rowCount > 2) continue;
        const fgProb = Math.min(1, grp.count / rowCount);
        const lift = Math.log(Math.max(1.01, fgProb / bgProb));
        // Ignore words with essentially zero enrichment over background
        if (lift < 0.7 && rowCount > 3) continue;
        const score = grp.weighted * lift;
        scored.push({
          word: grp.bestSurf,
          count: grp.count,
          score,
          varieties: [...grp.varieties].slice(0, 4),
          matchTokens: grp.matchTokens,
        });
      }

      scored.sort((a, b) => b.score - a.score || b.count - a.count);
      const topCandidates = scored.slice(0, 5);
      if (topCandidates.length === 0) continue;

      // Pick up to 3 concise, diverse sample sentences attesting the top candidates
      const samplePairs: Array<{ sourceText: string; targetText: string; variety: string }> = [];
      const seenSamples = new Set<string>();
      const seenVarieties = new Set<string>();
      const candidateRows = [...matchedRows.keys()]
        .map((idx) => this.rows[idx])
        .filter((r) => (r.texts[queryLang] || '').length <= 160 && (r.texts[targetLang] || '').length <= 200)
        .sort((a, b) => (a.texts[queryLang] || '').length - (b.texts[queryLang] || '').length);

      for (const pass of [0, 1]) {
        for (const r of candidateRows) {
          if (samplePairs.length >= 3) break;
          const src = r.texts[queryLang] || '';
          const tgt = r.texts[targetLang] || '';
          const dedup = normalizeLookupKey(tgt, targetLang);
          if (seenSamples.has(dedup)) continue;
          if (pass === 0 && r.variety && seenVarieties.has(r.variety)) continue;
          const tgtToks = tokenize(tgt, targetLang);
          const containsTop = topCandidates.slice(0, 2).some((c) => tgtToks.some((tt) => c.matchTokens.has(tt)));
          if (pass === 0 && !containsTop) continue;
          seenSamples.add(dedup);
          if (r.variety) seenVarieties.add(r.variety);
          samplePairs.push({ sourceText: src, targetText: tgt, variety: r.variety });
        }
        if (samplePairs.length >= 3) break;
      }

      hints.push({
        queryWord: qTok,
        matchCount: rowCount,
        candidates: topCandidates.map((c) => ({
          word: c.word,
          count: c.count,
          score: Number(c.score.toFixed(2)),
          varieties: c.varieties,
        })),
        samplePairs,
      });
    }

    return hints;
  }

  /**
   * Priority 4: Retrieves the closest authentic vocabulary & grammar pattern examples
   * strictly from datasets that contain `targetLang` (never mixes dialects!).
   * Uses both exact tokens and morphological stems, diversifying across dialect varieties.
   */
  public findRelevantExamples(
    queryText: string,
    queryLang: string,
    targetLang: string,
    limit = 5
  ): EntryRow[] {
    this.ensureLoaded();
    if (this.rows.length === 0 || limit <= 0) return [];

    const tokMap = this.tokenIndex.get(queryLang);
    const stemMap = this.stemIndex.get(queryLang);
    if ((!tokMap || tokMap.size === 0) && (!stemMap || stemMap.size === 0)) return [];

    const tokens = tokenize(queryText, queryLang);
    if (tokens.length === 0) return [];

    const normQuery = normalizeLooseKey(queryText, queryLang);
    const isShortQuery = tokens.length <= 2;
    const scores = new Map<number, number>();
    const hitCounts = new Map<number, number>();

    for (const tok of tokens) {
      const exactHits = tokMap?.get(tok) || [];
      const exactWeight = exactHits.length <= 15 ? 4 : exactHits.length <= 60 ? 2.5 : exactHits.length <= 180 ? 1.5 : 1;
      const seenForTok = new Set<number>();
      for (const idx of exactHits) {
        const row = this.rows[idx];
        if (!row.texts[targetLang]) continue;
        seenForTok.add(idx);
        scores.set(idx, (scores.get(idx) || 0) + exactWeight);
        hitCounts.set(idx, (hitCounts.get(idx) || 0) + 1);
      }

      const st = stemToken(tok, queryLang);
      if (st && st.length >= 3) {
        const stemHits = stemMap?.get(st) || [];
        const stemWeight = (stemHits.length <= 20 ? 3.2 : stemHits.length <= 80 ? 2.1 : 1.2) * 0.8;
        for (const idx of stemHits) {
          if (seenForTok.has(idx)) continue;
          const row = this.rows[idx];
          if (!row.texts[targetLang]) continue;
          scores.set(idx, (scores.get(idx) || 0) + stemWeight);
          hitCounts.set(idx, (hitCounts.get(idx) || 0) + 1);
        }
      }
    }

    if (scores.size === 0) return [];

    const ranked = [...scores.entries()]
      .map(([idx, rawScore]) => {
        const row = this.rows[idx];
        const srcText = row.texts[queryLang] || '';
        const srcTokens = tokenize(srcText, queryLang);
        const matched = hitCounts.get(idx) || 0;
        const denom = Math.max(1, tokens.length + srcTokens.length);
        const dice = (2 * matched) / denom;
        let finalScore = rawScore + dice * (isShortQuery ? 9 : 6);
        if (!row.isBuiltIn) finalScore += 0.5;
        if (normQuery.length >= 6 && srcText) {
          const normSrc = normalizeLooseKey(srcText, queryLang);
          if (normSrc.length >= 6 && (normSrc.includes(normQuery) || normQuery.includes(normSrc))) {
            finalScore += 8;
          }
        }
        return { idx, finalScore, matched, len: srcText.length, variety: row.variety };
      })
      .sort((a, b) => {
        if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
        return a.len - b.len;
      })
      .slice(0, limit * 8);

    const results: EntryRow[] = [];
    const seen = new Set<string>();
    const varietyCounts = new Map<string, number>();

    // First pass: diversify across varieties so no single dialect or outlier typo dominates
    for (const pass of [0, 1]) {
      for (const item of ranked) {
        if (results.length >= limit) break;
        if (tokens.length >= 3 && item.matched < 1) continue;
        const row = this.rows[item.idx];
        const tgtText = row.texts[targetLang];
        const srcText = row.texts[queryLang];
        if (!tgtText || !srcText || srcText.length > 360) continue;
        const key = normalizeLookupKey(tgtText, targetLang);
        if (seen.has(key)) continue;
        const vKey = row.variety || '__none__';
        if (pass === 0 && (varietyCounts.get(vKey) || 0) >= Math.max(1, Math.ceil(limit / 3))) continue;
        seen.add(key);
        varietyCounts.set(vKey, (varietyCounts.get(vKey) || 0) + 1);
        results.push(row);
      }
      if (results.length >= limit) break;
    }

    return results;
  }
}

export const universalCorpusEngine = new UniversalCorpusEngine();
