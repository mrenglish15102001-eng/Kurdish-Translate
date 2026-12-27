import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  universalCorpusEngine,
  type CorpusAlternative,
} from './server/universalCorpusEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Shared server-side Gemini clients (never exposed to browser)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Strict allowlists for input validation
const LANGUAGE_INFO: Record<
  string,
  { name: string; nativeName: string; script: string; direction: 'ltr' | 'rtl'; voiceLang: string; isKurdish: boolean; dualScript?: boolean }
> = {
  ckb: { name: 'Sorani Kurdish (Central Kurdish)', nativeName: 'کوردیی سۆرانی', script: 'Arabic-based Kurdish script (with explicit vowels ە، ۆ، ێ، و، ی, velar ڵ, trilled ڕ)', direction: 'rtl', voiceLang: 'ar-IQ', isKurdish: true },
  kmr: { name: 'Kurmanji Kurdish (Northern Kurdish)', nativeName: 'Kurdî Kurmancî', script: 'Latin Hawar alphabet (ç, ê, î, ş, û)', direction: 'ltr', voiceLang: 'tr-TR', isKurdish: true },
  hac: { name: 'Hawrami / Gorani Kurdish', nativeName: 'هەورامی', script: 'Arabic-based Hawrami/Gorani script (plus Latin transliteration)', direction: 'rtl', voiceLang: 'fa-IR', isKurdish: true, dualScript: true },
  zza: { name: 'Zazaki (Dimli / Kirmancki)', nativeName: 'Zazakî', script: 'Latin Zazaki alphabet (ç, ê, î, ş, û)', direction: 'ltr', voiceLang: 'tr-TR', isKurdish: true },
  sdh: { name: 'Kalhuri / Southern Kurdish', nativeName: 'کوردیی کەلهوڕی', script: 'Arabic-based Southern Kurdish script (plus Latin transliteration)', direction: 'rtl', voiceLang: 'fa-IR', isKurdish: true, dualScript: true },
  lki: { name: 'Laki Kurdish', nativeName: 'لەکی', script: 'Arabic-based Kurdish/Laki script (plus Latin transliteration)', direction: 'rtl', voiceLang: 'fa-IR', isKurdish: true, dualScript: true },
  lrc: { name: 'Luri', nativeName: 'لری', script: 'Persian-based script', direction: 'rtl', voiceLang: 'fa-IR', isKurdish: true },
  tly: { name: 'Talysh', nativeName: 'تالشی', script: 'Persian-based Talysh script (plus Latin Tolışi transliteration)', direction: 'rtl', voiceLang: 'fa-IR', isKurdish: false, dualScript: true },
  bal: { name: 'Balochi', nativeName: 'بلوچی', script: 'Arabic/Persian-based Balochi script (plus Latin transliteration)', direction: 'rtl', voiceLang: 'ur-PK', isKurdish: false, dualScript: true },
  glk: { name: 'Gilaki', nativeName: 'گیلکی', script: 'Persian-based Gilaki script (plus Latin transliteration)', direction: 'rtl', voiceLang: 'fa-IR', isKurdish: false, dualScript: true },
  en: { name: 'English', nativeName: 'English', script: 'Latin script', direction: 'ltr', voiceLang: 'en-US', isKurdish: false },
  fa: { name: 'Persian (Farsi)', nativeName: 'فارسی', script: 'Persian script', direction: 'rtl', voiceLang: 'fa-IR', isKurdish: false },
  ar: { name: 'Arabic', nativeName: 'العربية', script: 'Arabic script', direction: 'rtl', voiceLang: 'ar-SA', isKurdish: false },
  tr: { name: 'Turkish', nativeName: 'Türkçe', script: 'Latin Turkish alphabet', direction: 'ltr', voiceLang: 'tr-TR', isKurdish: false },
};

const VALID_LANG_CODES = new Set(Object.keys(LANGUAGE_INFO));
const VALID_SOURCE_CODES = new Set([...Object.keys(LANGUAGE_INFO), 'auto']);
const STYLE_INSTRUCTIONS: Record<string, string> = {
  standard: 'Balanced, accurate, standard contemporary usage.',
  natural: 'Natural everyday spoken conversation with authentic idioms.',
  formal: 'Formal, respectful, official, and polished tone.',
  academic: 'Academic and scholarly register with precise terminology.',
  professional: 'Clear professional business and workplace register.',
  literary: 'Literary, poetic, and expressive register preserving rhythm and imagery.',
  simple: 'Simple, clear, beginner-friendly phrasing avoiding obscure words.',
};

const MAX_TEXT_LENGTH = 8000;
const CACHE_MAX = 250;

// Simple bounded in-memory LRU cache for fast repeated lookups
class SimpleCache<T> {
  private map = new Map<string, { value: T; expiresAt: number }>();
  private maxSize: number;
  private ttlMs: number;
  constructor(maxSize: number, ttlMs = 1000 * 60 * 30) {
    this.maxSize = maxSize;
    this.ttlMs = ttlMs;
  }
  get(key: string): T | undefined {
    const entry = this.map.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return undefined;
    }
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }
  set(key: string, value: T): void {
    if (this.map.size >= this.maxSize) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey) this.map.delete(oldestKey);
    }
    this.map.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }
  clear(): void {
    this.map.clear();
  }
}

const translationCache = new SimpleCache<Record<string, unknown>>(CACHE_MAX);
const dictionaryCache = new SimpleCache<Record<string, unknown>>(120);
const dialectCache = new SimpleCache<Record<string, unknown>>(80);

interface SemanticBridgeResult {
  detectedLanguage: string;
  primary: string;
  alternatives: string[];
}

interface LockedCorpusHit {
  detected: string;
  target: string;
  translation: string;
  latinScript: string;
  latinPronunciation: string;
  alternatives: CorpusAlternative[];
  note: string;
}

const bridgeCache = new SimpleCache<SemanticBridgeResult>(500);

function clearTranslationCaches(): void {
  translationCache.clear();
  bridgeCache.clear();
  dialectCache.clear();
}

async function semanticBridgeTranslate(
  cleanText: string,
  sourceLang: string,
  bridgeLang: string
): Promise<SemanticBridgeResult | null> {
  const key = `${sourceLang}|${bridgeLang}|${cleanText}`;
  const cached = bridgeCache.get(key);
  if (cached) return cached;

  const sourceHint =
    sourceLang === 'auto'
      ? 'auto-detected language'
      : `${LANGUAGE_INFO[sourceLang]?.name || sourceLang} (${sourceLang})`;
  const bridgeName = LANGUAGE_INFO[bridgeLang]?.name || bridgeLang;

  try {
    const interaction = await createTextInteraction({
      model: PRIMARY_TRANSLATION_MODEL,
      system_instruction: `You are a precise multilingual translator. Translate the user text faithfully into clear, natural ${bridgeName} (${bridgeLang}). Also provide up to 2 very close literal/synonymous ${bridgeName} phrasings of the exact same meaning (no paraphrases, no extra words).`,
      input: `Source language hint: ${sourceHint}\nTarget bridge language: ${bridgeName} (${bridgeLang})\nText:\n"""\n${cleanText}\n"""`,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedLanguage: { type: 'string', enum: Object.keys(LANGUAGE_INFO) },
            primary: { type: 'string' },
            alternatives: { type: 'array', items: { type: 'string' } },
          },
          required: ['detectedLanguage', 'primary'],
        },
      },
      store: false,
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(interaction.output_text, {});
    const primary = typeof parsed.primary === 'string' ? parsed.primary.trim() : '';
    if (!primary) return null;

    const rawAlts = Array.isArray(parsed.alternatives) ? parsed.alternatives : [];
    const alternatives = rawAlts
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((s) => s.trim())
      .filter((s) => s.toLowerCase() !== primary.toLowerCase())
      .slice(0, 2);

    const detectedLanguage =
      typeof parsed.detectedLanguage === 'string' && VALID_LANG_CODES.has(parsed.detectedLanguage)
        ? parsed.detectedLanguage
        : sourceLang === 'auto'
        ? 'en'
        : sourceLang;

    const result: SemanticBridgeResult = { detectedLanguage, primary, alternatives };
    bridgeCache.set(key, result);
    return result;
  } catch {
    return null;
  }
}

// In-memory sliding-window rate limiter per IP
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 90;

function rateLimiter(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    return;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  next();
}

function ensureApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

function parseJsonSafe<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const cleaned = raw
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '');
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

function extractErrorMessage(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'API key error. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'API quota reached temporarily. Please wait a moment or check your billing tier in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: msg || 'Translation service encountered an error. Please try again.',
  };
}

const PRIMARY_TRANSLATION_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429');
}

type ModelCreateParams = Parameters<typeof ai.interactions.create>[0] & {
  model: string;
  generation_config?: Record<string, unknown>;
};

async function createTextInteraction(params: ModelCreateParams) {
  try {
    return await ai.interactions.create({ ...params, stream: false });
  } catch (err) {
    if (isQuotaError(err) && params.model !== FALLBACK_MODEL) {
      return await ai.interactions.create({
        ...params,
        model: FALLBACK_MODEL,
        stream: false,
        generation_config: params.generation_config
          ? { ...params.generation_config, thinking_level: 'minimal' }
          : { thinking_level: 'minimal' },
      });
    }
    throw err;
  }
}

async function createTextStream(params: ModelCreateParams) {
  try {
    return await ai.interactions.create({ ...params, stream: true });
  } catch (err) {
    if (isQuotaError(err) && params.model !== FALLBACK_MODEL) {
      return await ai.interactions.create({
        ...params,
        model: FALLBACK_MODEL,
        stream: true,
        generation_config: params.generation_config
          ? { ...params.generation_config, thinking_level: 'minimal' }
          : { thinking_level: 'minimal' },
      });
    }
    throw err;
  }
}

const CORE_LINGUISTIC_SYSTEM_PROMPT = `You are Kurdify's senior multilingual linguist specializing in Kurdish varieties alongside English, Persian, Arabic, and Turkish.

CRITICAL ACCURACY RULES:
1. NEVER treat Kurdish as one uniform language. Strictly preserve the exact chosen variety:
   - ckb (Sorani / Central Kurdish): Arabic-based Kurdish script (ە ۆ ێ و ی ڵ ڕ ڤ ژ چ پ گ), NO grammatical gender, suffixes -eke/-êk, e.g., "ئاو" (aw), "دڵ" (dił).
   - kmr (Kurmanji / Northern Kurdish): Latin Hawar alphabet (ç, ê, î, ş, û), preserves masculine/feminine gender and oblique case, e.g., "av", "dil".
   - hac (Hawrami / Gorani): Distinct Gorani literary language — NEVER return Sorani! Strictly follow the user's verified Hawrami (Luhon) grammar rules for every sentence:
     * Independent pronouns & ergative clitics (user's exact system):
       - 1sg: من (clitic ـم / ـەم)
       - 2sg: تۆ (clitic ـت / ـەت)
       - 3sg masc (he/that boy): ئار (clitic ـش / ـەش)
       - 3sg fem (she/that girl): ئارە (clitic ـش / ـەش)
       - 1pl: ئێمە (clitic ـما / ـمان)
       - 2pl: شمە (clitic ـتا / ـتان)
       - 3pl (they): ئارێ (clitic ـشا / ـشان)
     * Ergative past transitive rule: In past transitive sentences, attach the agent clitic (ـم، ـت، ـش، ـما، ـتا، ـشا) to the object (or verb stem: سانام، سانات، ساناش، ساناما، ساناتا، ساناشا), NEVER Sorani -ی/-مان/-تان/-یان!
       Examples: "من کتێبەکەم ئارد." (I brought the book), "تۆ وانەکەت واناوە؟", "ئار دەسش پەنە کەرد." (he started), "ئارە نامەکەش نوویستە." (she wrote the letter), "ئێمە یانەکەما پاک کەردۆ." (we cleaned the house), "شمە کتێبەکەتا ئارد؟", "ئارێ کارەکەشا تەمام کەرد."
     * Noun definiteness & gender marking: definite ـەکە (دەفتەرەکە); indefinite masculine ـێو / ـو (دەفتەرێو); indefinite feminine ـێوە / ـە (دەفتەرێوە). Adjectives can reflect gender/indefiniteness (تازە / تازێو / تازێوە, e.g., "ئار دەفتەرێو تازەش سانا.").
     * Present / Future verb endings (model verb سانای = to buy):
       - 1sg: ـوو (سانوو, کەروو, ژیوو, وانوو, گێڵوو, تاوو, زانوو)
       - 2sg: ـی (سانی, کەری, ژیوی, وانی, تاوی)
       - 3sg (masc/fem): ـۆ (سانۆ, وارۆ)
       - 1pl: ـمێ (سانمێ, بوینمێوە)
       - 2pl: ـدێ (ساندێ, منیشدێرە)
       - 3pl: ـا (سانا)
       - Imperative / short form: ـە (دەفتەرەکەی سانە. / بەرە.)
     * Future tense: use سەوای (tomorrow) or appropriate future time word + present verb form (e.g., "من سەوای دەفتەرێو سانوو.", "ئار سەوای دەفتەرێو سانۆ.", "ئارە سەوای دەفتەرێوە سانۆ.", "شمە سەوای دەفتەرێو ساندێ؟").
     * Other tenses & aspects:
       - Present Progressive: ئیسە خەریکەنا + subjunctive (من ئیسە خەریکەنا دەفتەرێو بسانوو.)
       - Past Progressive: خەریک بێنا + subjunctive (من خەریک بێنا دەفتەرەکەی بسانوو.)
       - Present Perfect: stem + ـەن / بییەن (ئار دەفتەرەکەش سانان.)
       - Past Perfect: past + بێ (ئارە دەفتەرەکەش سانا بێ.)
       - Future Progressive: سەوای خەریکی بیمی + subjunctive (ئێمە سەوای خەریکی بیمی دەفتەرێو بسانمێ.)
       - Conditional / Imperative: ئەگەر دەفتەرێو سانی، ئارۆ سانەش.
     * 1sg copula: -ەنا (خاسەنا = I am fine, کوردەنا = I am Kurdish, مامۆسانا = I am a teacher, دکتۆرەنا = I am a doctor, وەنیارەنا = I am a student, سەڵتەنا = I am single). 2sg copula: -ەنی (چەنینی؟ = how are you?).
     * Core verbs (infinitives): لوای (go), ئامای (come), نیشتەی (sit), هۆرزای/هۆرسای (stand up), بەردەی (take), ئاردەی (bring), دای (give), ورگێرتەی (receive), سانای (buy), نوویستەی (write), وانای (read/study), واتەی (say), پەرسای (ask), زانای (know), یادکەردەی (remember), دیەی (see), ژەنەوای (hear), حەزکەردەی (like), تەرسای (fear), وەشویستەی (love), واردەی (eat), واردەیۆ (drink), پاککەردەی (clean), کەردەی (do/make), بەستەی (close), کەردەیوە (open), وتەی (sleep), بێداربێی (wake up), شۆردەی (wash), ئیستەی (find), دروست کەردەی (build/make), وارای (rain).
     * Prepositions, time adverbs & conjunctions: جە (in/at/from), لە، پەنە، و، بەڵام، یان، چەنی/چنی (with), چکۆ (where), چێگە (here), پەی (for), دماو (after), وێم (myself), چێش (what), ئارۆ (today), سەوای (tomorrow), ئیسە (now), سەحەر (morning), زوو (early).
     * Core authentic vocabulary: سڵام (hello), سوبحت وەش (good morning), دماو نیمەڕۆیت وەش (good afternoon), وێرەگات وەش (good evening), شەوەت وەشە (good night), فرە (very/much), خاس (good/well), گۆلانە (small), هەرمانە (job/work), یانە (house/home), وانگا (school), زانگا (university), دەگا (village), تاتە (father), ئەڎا (mother), برێ (brother), واڵە (sister), واردە (food), زوان (language), نامێ (name), کەو (blue), وەش گەرەکا (like/love), یۆتری (each other), بوینمێوە (meet again).
     * Verified examples: "My name is Ahmad." → "نامێ من ئەحمەدا." (Namê min Ehmeda.); "I live in Kurdistan." → "من جە کوردسانەنە ژیوو."; "I speak Hawrami." → "من بە هەورامی قسێ کەروو."; "What is your job?" → "چ هەرمانێ کەری؟"; "I hope we meet again." → "هیوادارنا دووبارە یۆتری بوینمێوە."
     * Always provide Arabic-based Hawrami script AND accurate Latin transliteration.
   - zza (Zazaki / Dimli / Kirmancki): Distinct Kurdish variety of Northern Kurdistan (Bakur) in Latin Zazaki script — do NOT return Kurmanji! E.g., "awe", "zerrî" (heart), "keye" (home), "zaf" (very).
   - sdh (Kalhuri / Southern Kurdish): Distinct Kurdish variety of Eastern & Southern Kurdistan (Kirmaşan, Îlam, Xaneqîn) — do NOT copy Sorani verbatim! Use Arabic-based Southern Kurdish script AND Latin transliteration, e.g., "چوونی؟" (çûnî?), "خوەش" (xweş), "داڵگ" (dałig = mother), "فرە" (fire = very).
   - lki (Laki Kurdish): Distinct Kurdish variety spoken across Lakistan, Kirmaşan, Loristan, and Îlam (Eastern Kurdistan) — do NOT return standard Persian or copy Sorani verbatim! Preserves ergative past constructions, distinct lexicon (e.g., "فرە" fire = very, "دەس" des = hand, "ئمڕوو" imřû = today, "خاس" xas = good, "مە" me = I/me in some subdialects, "چوونی؟" çûnî? = how are you?). Provide Arabic-based script AND Latin transliteration.
   - lrc (Luri): Distinct Southwestern Iranic variety (including Luri Bakhtiari) — NEVER return standard Persian or Sorani Kurdish (avoid Sorani "ە")! Use authentic Luri vocabulary and grammar (e.g., "مو" mo = I, "تو" to = you, "هو" ho = he/she, "ایما" îma = we, "ایسا" îsa = you pl., "گوۊ" gû = brother, "دڌۊ" diřû = sister, "دا" da = mother, "بئۊ/بۉ" beu = father, "قلوه/غلوه" qilwe = very/much, "خۊ/خیف" xû/xîf = good, "ٱۉ" ow = water, "نون" nun = bread, "اخومت" axomet = I love you, "وا" wa = with, "سی" sî = for). When following saved Pāpêrik reference examples, mirror their authentic Luri wording and spelling.
   - tly (Talysh): Distinct Northwestern Iranic language of the Talysh mountains and southwestern Caspian coast — NEVER return standard Persian, Azerbaijani, or Kurdish! Do NOT use Kurdish letters (ڵ، ڕ، ە، ۆ، ێ) — write in Persian-based Talysh script (e.g., "از" az = I, "چْمْه" çımı = my, "اوری" ıvrı = today, "خْشْ" xoş = happy/pleasant, "لوئَه" lue = word/speech) AND Latin Tolışi transliteration.
   - bal (Balochi): Distinct Northwestern Iranic language of Balochistan — NEVER return Urdu, Persian, or Kurdish! Do NOT use Kurdish letters (ڵ، ڕ، ە، ۆ، ێ). Keep copulas exact: 1sg is "آں" ("من وش آں" = I am well), 2sg is "ئے" ("تو وش ئے؟" = are you well?, "چتورئے؟" = how are you?), 3sg is "اِنت" ("باز شر اِنت" = very good). Core lexicon: "آپ" āp = water, "نان" nān = bread, "مرچی" marčī = today, "منتواری" minnatwārī = thank you. Provide Arabic/Persian-based Balochi script AND Latin transliteration.
   - glk (Gilaki): Distinct Caspian Northwestern Iranic language of Gilan — NEVER return standard Persian or Kurdish! Do NOT use Kurdish letters (ڵ، ڕ، ە، ۆ، ێ). Preserve authentic Gilaki vocabulary, reverse ezafe, and verb forms (e.g., "سلام، تی حال چطوره؟" salâm tî hâl chetore?, "مو" mo = I, "تو/تی" to/tî = you/your, "گیلان هوا" Gîlân havâ = Gilan's weather, "گب زئن" gab zen = speak/chat, "آب/او" ow = water, "خوب" xûb / "خورم" xorom). Provide Persian-based Gilaki script AND Latin transliteration.
2. Translate directly between the source and target language whenever possible rather than pivoting blindly through Sorani.
3. Use authentic Kurdish regional identity whenever geography or identity arises: refer to Eastern Kurdistan (Rojhelat / ڕۆژهەڵات), Southern Kurdistan (Bashur / باشوور), Northern Kurdistan (Bakur / باکوور), Western Kurdistan (Rojava / ڕۆژئاوا), and Kurdistan — NEVER label Kurds as "Iranian Kurds", "Turkish Kurds", "Iraqi Kurds", or "Syrian Kurds", and never default example cities to Tehran.
4. Preserve context, idioms, cultural expressions, tone, and sentence structure — never translate word-by-word mechanically.
4. Be honest about certainty: for low-resource varieties (Hawrami, Zazaki, Kalhuri, Luri), set confidence to "moderate" or "uncertain" if an expression lacks a well-attested direct equivalent, and note regional variability.
5. For every target output, provide clean, learner-friendly Latin pronunciation/romanization using Kurdish-friendly diacritics (ç, ş, ê, î, û, ł, ř) and IPA when reliable.`;

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use('/api', rateLimiter);

// Health endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  const coverage = universalCorpusEngine.getCoverageByLanguage();
  res.json({
    ok: true,
    service: 'kurdish-language-api',
    totalDatasets: universalCorpusEngine.getDatasets().length,
    totalIndexedRows: universalCorpusEngine.getTotalRowCount(),
    coverageByLanguage: coverage,
    hawramiTsvSentences: universalCorpusEngine.getDatasetSize('builtin-hawrami-tsv'),
    hawramiJsonlSentences:
      universalCorpusEngine.getDatasetSize('builtin-hawrami-eng-jsonl') +
      universalCorpusEngine.getDatasetSize('builtin-hawrami-eng-corpus-v2'),
    zazakiTsvSentences:
      universalCorpusEngine.getDatasetSize('builtin-zazaki-dimli-tsv') +
      universalCorpusEngine.getDatasetSize('builtin-zazaki-extra-tsv'),
    lakiTsvSentences: universalCorpusEngine.getDatasetSize('builtin-laki-tsv'),
    luriTsvSentences: universalCorpusEngine.getDatasetSize('builtin-luri-tsv'),
    kalhuriTsvSentences: universalCorpusEngine.getDatasetSize('builtin-kalhuri-tsv'),
    kalhuriJsonlSentences:
      universalCorpusEngine.getDatasetSize('builtin-kalhuri-eng-jsonl') +
      universalCorpusEngine.getDatasetSize('builtin-kalhuri-eng-corpus-v2'),
    talyshTsvSentences: universalCorpusEngine.getDatasetSize('builtin-talysh-tsv'),
    gilakiTsvSentences: universalCorpusEngine.getDatasetSize('builtin-gilaki-tsv'),
  });
});

// Dataset Registry Endpoints (universal dynamic uploads — no server restart required)
app.get('/api/datasets', (_req: Request, res: Response) => {
  res.json({
    datasets: universalCorpusEngine.getDatasets(),
    totalRows: universalCorpusEngine.getTotalRowCount(),
    coverageByLanguage: universalCorpusEngine.getCoverageByLanguage(),
  });
});

app.post('/api/datasets/upload', (req: Request, res: Response) => {
  try {
    const {
      fileName,
      content,
      name,
      sourceLangHint,
      targetLangHint,
      variety,
      county,
      orthography,
    } = req.body ?? {};

    if (typeof fileName !== 'string' || !fileName.trim()) {
      res.status(400).json({ error: 'Please provide a valid file name.' });
      return;
    }
    if (!/\.(tsv|csv|json|jsonl|ndjson|txt)$/i.test(fileName.trim())) {
      res.status(400).json({ error: 'Supported dataset formats are .tsv, .csv, .json, .jsonl, and .txt.' });
      return;
    }
    if (typeof content !== 'string' || !content.trim()) {
      res.status(400).json({ error: 'Uploaded dataset file is empty.' });
      return;
    }
    if (content.length > 12_000_000) {
      res.status(400).json({ error: 'Dataset file exceeds the 12 MB limit.' });
      return;
    }

    const safeSourceHint =
      typeof sourceLangHint === 'string' && VALID_LANG_CODES.has(sourceLangHint) ? sourceLangHint : undefined;
    const safeTargetHint =
      typeof targetLangHint === 'string' && VALID_LANG_CODES.has(targetLangHint) ? targetLangHint : undefined;

    const dataset = universalCorpusEngine.addUploadedDataset({
      fileName: fileName.trim(),
      content,
      name: typeof name === 'string' ? name.trim().slice(0, 80) : undefined,
      sourceLangHint: safeSourceHint,
      targetLangHint: safeTargetHint,
      variety: typeof variety === 'string' ? variety.trim().slice(0, 60) : undefined,
      county: typeof county === 'string' ? county.trim().slice(0, 60) : undefined,
      orthography: typeof orthography === 'string' ? orthography.trim().slice(0, 60) : undefined,
    });

    clearTranslationCaches();

    res.status(201).json({
      ok: true,
      dataset,
      datasets: universalCorpusEngine.getDatasets(),
      totalRows: universalCorpusEngine.getTotalRowCount(),
      coverageByLanguage: universalCorpusEngine.getCoverageByLanguage(),
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to parse and index dataset.',
    });
  }
});

app.delete('/api/datasets/:id', (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  if (!id || !/^[a-z0-9_-]+$/i.test(id)) {
    res.status(400).json({ error: 'Invalid dataset ID.' });
    return;
  }
  const removed = universalCorpusEngine.removeUploadedDataset(id);
  if (!removed) {
    res.status(404).json({ error: 'Uploaded dataset not found (built-in datasets cannot be removed).' });
    return;
  }
  clearTranslationCaches();
  res.json({
    ok: true,
    datasets: universalCorpusEngine.getDatasets(),
    totalRows: universalCorpusEngine.getTotalRowCount(),
    coverageByLanguage: universalCorpusEngine.getCoverageByLanguage(),
  });
});

// 1. Fast Contextual Translation (JSON with pronunciation, IPA, alternatives, confidence)
app.post('/api/translate', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const {
      text,
      sourceLang = 'auto',
      targetLang = 'ckb',
      style = 'standard',
      includeBreakdown = false,
    } = req.body ?? {};

    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Please provide text to translate.' });
      return;
    }
    const cleanText = text.trim();
    if (cleanText.length > MAX_TEXT_LENGTH) {
      res.status(400).json({ error: `Text exceeds maximum length of ${MAX_TEXT_LENGTH} characters.` });
      return;
    }
    if (!VALID_SOURCE_CODES.has(sourceLang) || !VALID_LANG_CODES.has(targetLang)) {
      res.status(400).json({ error: 'Invalid source or target language code.' });
      return;
    }
    const safeStyle = typeof style === 'string' && STYLE_INSTRUCTIONS[style] ? style : 'standard';

    // Universal target-prioritized corpus resolution (works dynamically for ALL built-in & uploaded datasets)
    let lockedCorpusHit: LockedCorpusHit | null = null;
    let effectiveSource = sourceLang;

    // Priority 1 & 2: Direct exact match (and cross-dataset shared-language exact match) — 0ms, zero API calls
    if (sourceLang === 'auto') {
      const autoHit = universalCorpusEngine.detectSourceExactMatch(cleanText, targetLang);
      if (autoHit) {
        effectiveSource = autoHit.detectedLang;
        lockedCorpusHit = {
          detected: autoHit.detectedLang,
          target: targetLang,
          translation: autoHit.match.translation,
          latinScript: autoHit.match.latinScript,
          latinPronunciation: autoHit.match.latinPronunciation,
          alternatives: autoHit.match.alternatives,
          note: autoHit.match.note,
        };
      }
    } else if (sourceLang !== targetLang) {
      const directHit = universalCorpusEngine.findDirectExactMatch(cleanText, sourceLang, targetLang);
      if (directHit) {
        lockedCorpusHit = {
          detected: sourceLang,
          target: targetLang,
          translation: directHit.translation,
          latinScript: directHit.latinScript,
          latinPronunciation: directHit.latinPronunciation,
          alternatives: directHit.alternatives,
          note: directHit.note,
        };
      } else {
        const crossHit = universalCorpusEngine.findCrossDatasetExactMatch(cleanText, sourceLang, targetLang);
        if (crossHit) {
          lockedCorpusHit = {
            detected: sourceLang,
            target: targetLang,
            translation: crossHit.match.translation,
            latinScript: crossHit.match.latinScript,
            latinPronunciation: crossHit.match.latinPronunciation,
            alternatives: crossHit.match.alternatives,
            note: crossHit.match.note,
          };
        }
      }
    }

    if (lockedCorpusHit && !includeBreakdown) {
      res.json({
        sourceText: cleanText,
        sourceLanguage: sourceLang,
        detectedLanguage: lockedCorpusHit.detected,
        targetLanguage: lockedCorpusHit.target,
        style: safeStyle,
        translation: lockedCorpusHit.translation,
        latinScript: lockedCorpusHit.latinScript,
        latinPronunciation: lockedCorpusHit.latinPronunciation,
        ipa: '',
        alternatives: lockedCorpusHit.alternatives,
        wordByWord: [],
        notes: lockedCorpusHit.note,
        isDirectPair: true,
        confidence: 'verified',
        scriptLabel: LANGUAGE_INFO[lockedCorpusHit.target].script,
        timestamp: Date.now(),
        cached: true,
      });
      return;
    }

    const cacheKey = JSON.stringify({ cleanText, sourceLang, targetLang, safeStyle, includeBreakdown });
    const cached = translationCache.get(cacheKey);
    if (cached && !lockedCorpusHit) {
      res.json({ ...cached, cached: true });
      return;
    }

    // Dynamic semantic bridge (uses the highest-coverage shared language for targetLang — NEVER hardcoded to English!)
    const targetHasData = universalCorpusEngine.hasTargetData(targetLang);
    const bridgeLangs = targetHasData ? universalCorpusEngine.getBridgeLanguagesForTarget(targetLang) : [];
    const sourceMeanings =
      sourceLang !== 'auto' && sourceLang !== targetLang
        ? universalCorpusEngine.lookupSourceMeanings(cleanText, sourceLang)
        : {};

    let retrievalQuery = cleanText;
    let retrievalLang = sourceLang;
    let bridgeResult: SemanticBridgeResult | null = null;
    let internalSourceMeaning = '';

    if (!lockedCorpusHit && sourceLang !== targetLang) {
      const sharedBridge = bridgeLangs.find((lang) => Boolean(sourceMeanings[lang]));
      if (sourceLang !== 'auto' && bridgeLangs.includes(sourceLang)) {
        retrievalQuery = cleanText;
        retrievalLang = sourceLang;
      } else if (sharedBridge) {
        retrievalQuery = sourceMeanings[sharedBridge];
        retrievalLang = sharedBridge;
        internalSourceMeaning = sourceMeanings[sharedBridge];
      } else if (targetHasData && bridgeLangs.length > 0 && cleanText.length <= 320) {
        const preferredBridge = bridgeLangs[0];
        bridgeResult = await semanticBridgeTranslate(cleanText, sourceLang, preferredBridge);
        if (bridgeResult) {
          if (sourceLang === 'auto') {
            effectiveSource = bridgeResult.detectedLanguage;
          }
          const candidates = [bridgeResult.primary, ...bridgeResult.alternatives];
          for (const candidate of candidates) {
            const bridgeHit = universalCorpusEngine.findDirectExactMatch(candidate, preferredBridge, targetLang);
            if (bridgeHit) {
              lockedCorpusHit = {
                detected: effectiveSource === 'auto' ? bridgeResult.detectedLanguage : effectiveSource,
                target: targetLang,
                translation: bridgeHit.translation,
                latinScript: bridgeHit.latinScript,
                latinPronunciation: bridgeHit.latinPronunciation,
                alternatives: bridgeHit.alternatives,
                note: bridgeHit.note,
              };
              break;
            }
          }
          retrievalQuery = bridgeResult.primary;
          retrievalLang = preferredBridge;
          internalSourceMeaning = bridgeResult.primary;
        }
      }

      if (!internalSourceMeaning) {
        const firstKnownMeaning = sourceMeanings.en || sourceMeanings.fa || sourceMeanings.kmr || Object.values(sourceMeanings)[0];
        if (firstKnownMeaning) {
          internalSourceMeaning = firstKnownMeaning;
        }
      }
    }

    if (lockedCorpusHit && !includeBreakdown) {
      const verifiedPayload = {
        sourceText: cleanText,
        sourceLanguage: sourceLang,
        detectedLanguage: lockedCorpusHit.detected,
        targetLanguage: lockedCorpusHit.target,
        style: safeStyle,
        translation: lockedCorpusHit.translation,
        latinScript: lockedCorpusHit.latinScript,
        latinPronunciation: lockedCorpusHit.latinPronunciation,
        ipa: '',
        alternatives: lockedCorpusHit.alternatives,
        wordByWord: [],
        notes: lockedCorpusHit.note,
        isDirectPair: true,
        confidence: 'verified',
        scriptLabel: LANGUAGE_INFO[lockedCorpusHit.target].script,
        timestamp: Date.now(),
      };
      translationCache.set(cacheKey, verifiedPayload);
      res.json({ ...verifiedPayload, cached: true });
      return;
    }

    const targetMeta = LANGUAGE_INFO[targetLang];
    const sourceMeta = sourceLang === 'auto' ? null : LANGUAGE_INFO[sourceLang];

    // Build strictly target-isolated reference context (never mixes vocabulary from neighbouring dialects!)
    let targetDatasetBlock = '';
    if (lockedCorpusHit) {
      targetDatasetBlock = `\nMANDATORY AUTHORITATIVE ${targetMeta.name.toUpperCase()} TRANSLATION FROM THE SAVED DATASET:\nCopy this exact translation verbatim into "translation" without altering, rephrasing, or standardizing a single character:\n"${lockedCorpusHit.translation}"\nOnly generate accurate "latinScript", "latinPronunciation", "ipa", and "wordByWord" breakdown for this exact saved translation.\n`;
    } else if (targetHasData) {
      const queryLangForTarget =
        retrievalLang !== 'auto' && bridgeLangs.includes(retrievalLang)
          ? retrievalLang
          : bridgeLangs[0] || retrievalLang;
      const isShortQuery = retrievalQuery.trim().split(/\s+/).filter(Boolean).length <= 2;
      const phrases =
        queryLangForTarget && queryLangForTarget !== 'auto'
          ? universalCorpusEngine.findPhraseMatches(retrievalQuery, queryLangForTarget, targetLang, 4)
          : [];
      const wordHints =
        queryLangForTarget && queryLangForTarget !== 'auto'
          ? universalCorpusEngine.findWordAlignmentHints(retrievalQuery, queryLangForTarget, targetLang, isShortQuery ? 3 : 8)
          : [];
      const examples =
        queryLangForTarget && queryLangForTarget !== 'auto'
          ? universalCorpusEngine.findRelevantExamples(retrievalQuery, queryLangForTarget, targetLang, isShortQuery ? 8 : 6)
          : [];

      const parts: string[] = [];
      if (internalSourceMeaning) {
        parts.push(
          `Internal semantic meaning of the source text (DO NOT show this intermediate text in the response or notes; translate purely into ${targetMeta.name}): "${internalSourceMeaning}"`
        );
      }
      if (wordHints.length > 0) {
        const hintLines = wordHints.map((h) => {
          const candText = h.candidates
            .map((c) => {
              const v = c.varieties.length > 0 ? ` [${c.varieties.join('/')}]` : '';
              return `"${c.word}" (${c.count}x${v})`;
            })
            .join(', ');
          const sampleText = h.samplePairs
            .slice(0, 2)
            .map((sp) => `"${sp.sourceText}" -> "${sp.targetText}"`)
            .join(' | ');
          return `- "${h.queryWord}" (attested in ${h.matchCount} saved sentences): recurring ${targetMeta.name} stems/forms: ${candText}${sampleText ? `; e.g. ${sampleText}` : ''}`;
        });
        parts.push(
          `Dataset-derived ${targetMeta.name} vocabulary extracted from saved sentences (MANDATORY GROUNDING: when translating single words OR novel sentences, ALWAYS prefer these recurring attested ${targetMeta.name} roots/expressions over unattested or 1-off typo forms; for single-word verbs/nouns, output the natural citation/infinitive form of the strongest attested corpus root and include other recurring attested variants in "alternatives"):\n${hintLines.join('\n')}`
        );
      }
      if (phrases.length > 0) {
        const phraseLines = phrases.map((p, idx) => {
          const meta = p.variety ? ` [${p.variety}]` : '';
          return `${idx + 1}. "${p.sourceText}" -> "${p.targetText}"${meta}`;
        });
        parts.push(`Verified ${targetMeta.name} phrases & expressions from the saved target dataset:\n${phraseLines.join('\n')}`);
      }
      if (examples.length > 0) {
        const exLines = examples.map((ex, idx) => {
          const srcText = ex.texts[queryLangForTarget] || Object.values(ex.texts)[0] || '';
          const tgtText = ex.texts[targetLang] || '';
          const meta = [ex.variety, ex.orthography].filter(Boolean).join(', ');
          const tag = meta ? ` [${meta}]` : '';
          return `${idx + 1}. "${srcText}" -> "${tgtText}"${tag}`;
        });
        parts.push(
          `Authentic ${targetMeta.name} reference sentences from the saved target dataset (reuse this exact vocabulary, orthography, verb morphology, and grammar — NEVER leak words from Sorani or neighbouring dialects, and if evidence is limited set confidence to "moderate" or "uncertain"):\n${exLines.join('\n')}`
        );
      }
      if (parts.length > 0) {
        targetDatasetBlock = `\n${parts.join('\n\n')}\n`;
      }
    } else {
      const sourceExamples =
        sourceLang !== 'auto' && universalCorpusEngine.hasTargetData(sourceLang)
          ? universalCorpusEngine.findRelevantExamples(
              cleanText,
              sourceLang,
              universalCorpusEngine.getBridgeLanguagesForTarget(sourceLang)[0] || 'en',
              3
            )
          : [];
      const parts: string[] = [];
      if (internalSourceMeaning) {
        parts.push(
          `Verified source meaning (internal reference only — DO NOT show this intermediate text to the user; translate directly into ${targetMeta.name}): "${internalSourceMeaning}"`
        );
      }
      if (sourceExamples.length > 0) {
        const refLang = Object.keys(sourceExamples[0].texts).find((l) => l !== sourceLang) || 'en';
        const lines = sourceExamples.map((ex, idx) => `${idx + 1}. "${ex.texts[sourceLang]}" -> "${ex.texts[refLang]}"`);
        parts.push(`Reference meanings from the saved source dataset (internal reference only):\n${lines.join('\n')}`);
      }
      if (parts.length > 0) {
        targetDatasetBlock = `\n${parts.join('\n\n')}\n`;
      }
    }

    const hawramiGrammarBlock =
      targetLang === 'hac' && !lockedCorpusHit
        ? `\nMANDATORY HAWRAMI GRAMMAR CHECKLIST (HIGHEST PRIORITY for novel sentences — override conflicting pronoun/tense forms from older reference sentences):
- Pronouns & clitics: 1sg من (ـم/ـەم), 2sg تۆ (ـت/ـەت), 3sg masc ئار (ـش/ـەش — NEVER substitute ئاڐ/ئاڎ/ئەو), 3sg fem ئارە (ـش/ـەش), 1pl ئێمە (ـما/ـمان), 2pl شمە (ـتا/ـتان), 3pl ئارێ (ـشا/ـشان).
- Past transitive (ergative): attach the agent clitic to the object (e.g. من دەفتەرەکەم سانا. / ئار دەفتەرەکەش سانا. / ئارە نامەکەش نوویستە. / ئێمە یانەکەما پاک کەردۆ. / شمە کتێبەکەتا ئارد؟ / ئارێ کارەکەشا تەمام کەرد.) or verb (سانام، سانات، ساناش، ساناما، ساناتا، ساناشا). Never use Sorani past transitive endings!
- Gender & indefiniteness: definite ـەکە; indefinite masculine ـێو (دەفتەرێو); indefinite feminine ـێوە (دەفتەرێوە).
- Present/future verb endings: 1sg ـوو, 2sg ـی, 3sg ـۆ, 1pl ـمێ, 2pl ـدێ, 3pl ـا; imperative ـە. Future uses سەوای (tomorrow — use سەوای, not سەوا) or a future time word + present stem.
- Aspect/tense: past progressive (خەریک بێنا + subjunctive), present progressive (ئیسە خەریکەنا + subjunctive), present perfect (stem + ـەن/بییەن, e.g. ئار دەفتەرەکەش سانان.), past perfect (past + بێ, e.g. ئارە دەفتەرەکەش سانا بێ.).
- Prefer exact user-grammar verb stems: نوویستەی/نوویست (write/wrote), نیشتەی/منیشدێرە (sit), سانای (buy), ئاردەی (bring), بەردەی (take), کەردەی (do), بەستەی (close), پاککەردەی (clean), وانای (read), واتەی (say), واردەی (eat), واردەیۆ (drink), لوای (go), ئامای (come).\n`
        : '';

    const prompt = `Translate the following text into ${targetMeta.name} (${targetLang}) from ${
      sourceMeta ? `${sourceMeta.name} (${sourceLang})` : 'auto-detected language (one of: ckb, kmr, hac, zza, sdh, lki, lrc, tly, bal, glk, en, fa, ar, tr)'
    }.
Target script requirement: ${targetMeta.script}.
Translation style: ${safeStyle} — ${STYLE_INSTRUCTIONS[safeStyle]}
${targetMeta.dualScript ? 'Also populate "latinScript" with established Latin transliteration of the target translation.' : 'Leave "latinScript" as an empty string unless helpful.'}
${includeBreakdown ? 'Populate "wordByWord" with key word/phrase breakdowns (up to 16 tokens).' : 'Set "wordByWord" to an empty array [].'}
IMPORTANT: Never output intermediate bridge translations in "translation" or "notes". Never claim an AI-generated translation came directly from an uploaded dataset. Strictly produce ${targetMeta.name} only — never default to Sorani or mix dialects.
${hawramiGrammarBlock}${targetDatasetBlock}
Text to translate:
"""
${cleanText}
"""`;

    const interaction = await createTextInteraction({
      model: PRIMARY_TRANSLATION_MODEL,
      system_instruction: CORE_LINGUISTIC_SYSTEM_PROMPT,
      input: prompt,
      generation_config: {
        thinking_level: 'minimal',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedLanguage: {
              type: 'string',
              enum: Object.keys(LANGUAGE_INFO),
              description: 'ISO code of the detected or provided source language.',
            },
            translation: {
              type: 'string',
              description: 'Natural, accurate translation in the target language native script.',
            },
            latinScript: {
              type: 'string',
              description: 'Latin transliteration script for Hawrami/Kalhuri dual-script support.',
            },
            latinPronunciation: {
              type: 'string',
              description: 'Clear Latin phonetic pronunciation guide for reading aloud.',
            },
            ipa: {
              type: 'string',
              description: 'Approximate IPA transcription wrapped in slashes when reliable, else empty string.',
            },
            alternatives: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  text: { type: 'string' },
                  latinPronunciation: { type: 'string' },
                  register: { type: 'string' },
                  note: { type: 'string' },
                },
                required: ['text', 'latinPronunciation'],
              },
            },
            wordByWord: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  latin: { type: 'string' },
                  ipa: { type: 'string' },
                  meaning: { type: 'string' },
                  partOfSpeech: { type: 'string' },
                  tip: { type: 'string' },
                },
                required: ['word', 'latin', 'ipa', 'meaning'],
              },
            },
            notes: {
              type: 'string',
              description: 'Brief, helpful note on grammar, idiom, or dialect accuracy (optional).',
            },
            isDirectPair: {
              type: 'boolean',
              description: 'True if translated directly without relying on an intermediate dialect.',
            },
            confidence: {
              type: 'string',
              enum: ['high', 'moderate', 'uncertain'],
            },
            fallbackNote: {
              type: 'string',
              description: 'If not high confidence or indirect fallback was needed, explain honestly.',
            },
          },
          required: ['detectedLanguage', 'translation', 'latinPronunciation', 'isDirectPair', 'confidence'],
        },
      },
      store: false,
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(interaction.output_text, {});
    if (!parsed.translation || typeof parsed.translation !== 'string') {
      res.status(502).json({ error: 'Received an empty translation response. Please try again.' });
      return;
    }

    const detected = VALID_LANG_CODES.has(String(parsed.detectedLanguage))
      ? String(parsed.detectedLanguage)
      : sourceLang === 'auto'
      ? 'en'
      : sourceLang;

    const payload = {
      sourceText: cleanText,
      sourceLanguage: sourceLang,
      detectedLanguage: lockedCorpusHit ? lockedCorpusHit.detected : detected,
      targetLanguage: targetLang,
      style: safeStyle,
      translation: lockedCorpusHit ? lockedCorpusHit.translation : parsed.translation,
      latinScript: lockedCorpusHit?.latinScript || parsed.latinScript || '',
      latinPronunciation: lockedCorpusHit?.latinPronunciation || parsed.latinPronunciation || '',
      ipa: parsed.ipa || '',
      alternatives: lockedCorpusHit
        ? lockedCorpusHit.alternatives
        : Array.isArray(parsed.alternatives)
        ? parsed.alternatives.slice(0, 4)
        : [],
      wordByWord: Array.isArray(parsed.wordByWord) ? parsed.wordByWord.slice(0, 20) : [],
      notes: lockedCorpusHit ? lockedCorpusHit.note : parsed.notes || '',
      isDirectPair: lockedCorpusHit ? true : parsed.isDirectPair !== false,
      confidence: lockedCorpusHit
        ? 'verified'
        : ['high', 'moderate', 'uncertain'].includes(String(parsed.confidence))
        ? String(parsed.confidence)
        : 'high',
      fallbackNote: lockedCorpusHit ? '' : parsed.fallbackNote || '',
      scriptLabel: targetMeta.script,
      timestamp: Date.now(),
    };

    translationCache.set(cacheKey, payload);
    res.json({ ...payload, cached: false });
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 2. Streaming Translation (SSE) for ultra-responsive long-text display
app.post('/api/translate/stream', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  const { text, sourceLang = 'auto', targetLang = 'ckb', style = 'standard' } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim() || !VALID_SOURCE_CODES.has(sourceLang) || !VALID_LANG_CODES.has(targetLang)) {
    res.status(400).json({ error: 'Invalid translation request.' });
    return;
  }

  const targetMeta = LANGUAGE_INFO[targetLang];
  const sourceMeta = sourceLang === 'auto' ? null : LANGUAGE_INFO[sourceLang];
  const safeStyle = typeof style === 'string' && STYLE_INSTRUCTIONS[style] ? style : 'standard';

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    const stream = await createTextStream({
      model: PRIMARY_TRANSLATION_MODEL,
      system_instruction: `${CORE_LINGUISTIC_SYSTEM_PROMPT}\nReturn ONLY the translated text in ${targetMeta.name} (${targetMeta.script}). Do not add quotes, labels, or explanations.`,
      input: `Translate directly from ${sourceMeta ? sourceMeta.name : 'auto-detected language'} to ${targetMeta.name} (${safeStyle} style):\n\n${text.trim().slice(0, MAX_TEXT_LENGTH)}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });

    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
      }
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    const { message } = extractErrorMessage(err);
    res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
    res.end();
  }
});

// 3. Comprehensive Multilingual Dictionary
app.post('/api/dictionary', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { query, sourceLang = 'auto' } = req.body ?? {};
    if (typeof query !== 'string' || !query.trim()) {
      res.status(400).json({ error: 'Please enter a word or short phrase.' });
      return;
    }
    const cleanQuery = query.trim().slice(0, 120);
    const cacheKey = `${sourceLang}:${cleanQuery.toLowerCase()}`;
    const cached = dictionaryCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    // Ground Hawrami dictionary entries in the saved Hawrami parallel corpus
    let hawramiGrounding = '';
    if (sourceLang === 'hac' || sourceLang === 'en' || sourceLang === 'auto') {
      const lookupLang =
        sourceLang === 'hac'
          ? 'hac'
          : sourceLang === 'en'
          ? 'en'
          : /[\u0600-\u06FF]/.test(cleanQuery)
          ? 'hac'
          : 'en';
      const targetForHint = lookupLang === 'hac' ? 'en' : 'hac';
      const hints = universalCorpusEngine.findWordAlignmentHints(cleanQuery, lookupLang, targetForHint, 3);
      const examples = universalCorpusEngine.findRelevantExamples(cleanQuery, lookupLang, targetForHint, 4);
      const lines: string[] = [];
      if (hints.length > 0) {
        lines.push(
          ...hints.map((h) => {
            const cands = h.candidates.slice(0, 4).map((c) => `"${c.word}" (${c.count}x)`).join(', ');
            return `- "${h.queryWord}" (${h.matchCount} corpus matches): attested ${targetForHint === 'hac' ? 'Hawrami' : 'English'} forms: ${cands}`;
          })
        );
      }
      if (examples.length > 0) {
        lines.push(
          ...examples.slice(0, 3).map((ex, i) => `${i + 1}. "${ex.texts.hac || ''}" — "${ex.texts.en || ''}"`)
        );
      }
      if (lines.length > 0) {
        hawramiGrounding = `\nSaved Hawrami corpus evidence (use these attested Hawrami forms for the "hac" entry and examples when relevant):\n${lines.join('\n')}\n`;
      }
    }

    // Ground Kalhuri dictionary entries in the saved Kalhuri parallel corpus
    let kalhuriGrounding = '';
    if (sourceLang === 'sdh' || sourceLang === 'en' || sourceLang === 'auto') {
      const lookupLang =
        sourceLang === 'sdh'
          ? 'sdh'
          : sourceLang === 'en'
          ? 'en'
          : /[\u0600-\u06FF]/.test(cleanQuery)
          ? 'sdh'
          : 'en';
      const targetForHint = lookupLang === 'sdh' ? 'en' : 'sdh';
      const hints = universalCorpusEngine.findWordAlignmentHints(cleanQuery, lookupLang, targetForHint, 3);
      const examples = universalCorpusEngine.findRelevantExamples(cleanQuery, lookupLang, targetForHint, 4);
      const lines: string[] = [];
      if (hints.length > 0) {
        lines.push(
          ...hints.map((h) => {
            const cands = h.candidates.slice(0, 4).map((c) => `"${c.word}" (${c.count}x)`).join(', ');
            return `- "${h.queryWord}" (${h.matchCount} corpus matches): attested ${targetForHint === 'sdh' ? 'Kalhuri' : 'English'} forms: ${cands}`;
          })
        );
      }
      if (examples.length > 0) {
        lines.push(
          ...examples.slice(0, 3).map((ex, i) => `${i + 1}. "${ex.texts.sdh || ''}" — "${ex.texts.en || ''}"`)
        );
      }
      if (lines.length > 0) {
        kalhuriGrounding = `\nSaved Kalhuri corpus evidence (use these attested Kalhuri forms for the "sdh" entry and examples when relevant):\n${lines.join('\n')}\n`;
      }
    }

    const interaction = await createTextInteraction({
      model: 'gemini-helium',
      system_instruction: `${CORE_LINGUISTIC_SYSTEM_PROMPT}
You are generating a comprehensive multilingual dictionary entry for Kurdify.
Never fabricate obscure dialect words as certain facts. If a low-resource dialect form (Hawrami, Zazaki, Kalhuri, Luri) is uncertain or regional, add an honest brief note in "note".
Include entries for ALL 14 languages in "translationsByLanguage": ckb, kmr, hac, zza, sdh, lki, lrc, tly, bal, glk, en, fa, ar, tr.`,
      input: `Create a detailed multilingual dictionary entry for: "${cleanQuery}" (source hint: ${sourceLang}).${hawramiGrounding}${kalhuriGrounding}
Provide main meaning, alternative meanings, clear definition, part of speech, singular/plural forms (if noun), verb conjugations (if verb, else empty array), synonyms, antonyms, related expressions, example sentences, formal vs informal distinction, regional/dialect variations, common usage, and accurate translations across all 14 supported languages.`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedLanguage: { type: 'string', enum: Object.keys(LANGUAGE_INFO) },
            partOfSpeech: { type: 'string' },
            mainMeaning: { type: 'string' },
            alternativeMeanings: { type: 'array', items: { type: 'string' } },
            definition: { type: 'string' },
            latinPronunciation: { type: 'string' },
            ipa: { type: 'string' },
            singular: { type: 'string' },
            plural: { type: 'string' },
            conjugations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  tense: { type: 'string' },
                  form: { type: 'string' },
                  latin: { type: 'string' },
                  example: { type: 'string' },
                },
                required: ['tense', 'form', 'latin'],
              },
            },
            synonyms: { type: 'array', items: { type: 'string' } },
            antonyms: { type: 'array', items: { type: 'string' } },
            relatedExpressions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  expression: { type: 'string' },
                  latin: { type: 'string' },
                  meaning: { type: 'string' },
                },
                required: ['expression', 'meaning'],
              },
            },
            examples: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  original: { type: 'string' },
                  latin: { type: 'string' },
                  translation: { type: 'string' },
                  context: { type: 'string' },
                },
                required: ['original', 'latin', 'translation'],
              },
            },
            formalVsInformal: { type: 'string' },
            regionalVariations: { type: 'string' },
            commonUsage: { type: 'string' },
            translationsByLanguage: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  language: { type: 'string', enum: Object.keys(LANGUAGE_INFO) },
                  word: { type: 'string' },
                  latinScript: { type: 'string' },
                  latinPronunciation: { type: 'string' },
                  ipa: { type: 'string' },
                  note: { type: 'string' },
                },
                required: ['language', 'word', 'latinPronunciation'],
              },
            },
          },
          required: ['detectedLanguage', 'partOfSpeech', 'mainMeaning', 'definition', 'latinPronunciation', 'translationsByLanguage'],
        },
      },
      store: false,
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(interaction.output_text, {});
    if (!parsed.mainMeaning) {
      res.status(502).json({ error: 'Could not generate a dictionary entry for that term.' });
      return;
    }

    const list = Array.isArray(parsed.translationsByLanguage) ? parsed.translationsByLanguage : [];
    const payload = {
      query: cleanQuery,
      detectedLanguage: parsed.detectedLanguage || 'en',
      sourceType: 'ai_suggested',
      verificationNote: 'AI-generated linguistic suggestion. Verify specialized or regional dialect terms with native speakers or curated sources.',
      partOfSpeech: parsed.partOfSpeech || 'Term',
      mainMeaning: parsed.mainMeaning,
      alternativeMeanings: Array.isArray(parsed.alternativeMeanings) ? parsed.alternativeMeanings : [],
      definition: parsed.definition || '',
      latinPronunciation: parsed.latinPronunciation || '',
      ipa: parsed.ipa || '',
      singular: parsed.singular || '',
      plural: parsed.plural || '',
      conjugations: Array.isArray(parsed.conjugations) ? parsed.conjugations : [],
      synonyms: Array.isArray(parsed.synonyms) ? parsed.synonyms : [],
      antonyms: Array.isArray(parsed.antonyms) ? parsed.antonyms : [],
      relatedExpressions: Array.isArray(parsed.relatedExpressions) ? parsed.relatedExpressions : [],
      examples: Array.isArray(parsed.examples) ? parsed.examples : [],
      formalVsInformal: parsed.formalVsInformal || '',
      regionalVariations: parsed.regionalVariations || '',
      commonUsage: parsed.commonUsage || '',
      translationsByLanguage: list.map((item: Record<string, unknown>) => ({
        language: item.language,
        word: item.word,
        latinScript: item.latinScript || '',
        latinPronunciation: item.latinPronunciation || '',
        ipa: item.ipa || '',
        note: item.note || '',
        verified: false,
      })),
    };

    dictionaryCache.set(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

const KURDISH_DIALECT_CODES = ['ckb', 'kmr', 'hac', 'zza', 'sdh', 'lki', 'lrc'] as const;
const PRACTICE_CHAT_CODES = [...KURDISH_DIALECT_CODES, 'tly', 'bal', 'glk'] as const;

// 4. Side-by-side Kurdish-Dialect Comparison
app.post('/api/compare-dialects', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { text, sourceLang = 'en' } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Please enter a word or sentence to compare across Kurdish dialects.' });
      return;
    }
    const safeSource = VALID_SOURCE_CODES.has(sourceLang) ? sourceLang : 'en';
    const cleanText = text.trim().slice(0, 600);
    const targetDialects = KURDISH_DIALECT_CODES.filter((code) => code !== safeSource);
    const sourceMeta = safeSource === 'auto' ? null : LANGUAGE_INFO[safeSource];

    const cacheKey = `${safeSource}:${cleanText.toLowerCase()}`;
    const cached = dialectCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const targetLabels = targetDialects.map((c) => `${c} (${LANGUAGE_INFO[c].name})`).join(', ');
    const interaction = await createTextInteraction({
      model: PRIMARY_TRANSLATION_MODEL,
      system_instruction: `${CORE_LINGUISTIC_SYSTEM_PROMPT}
Translate the input from ${sourceMeta ? `${sourceMeta.name} (${safeSource})` : 'the detected language'} ONLY into these Kurdish dialects individually: ${targetLabels}.
Do NOT include international languages (en, fa, ar, tr) or repeat the source dialect (${safeSource}) in the output.
Never copy Sorani into Hawrami, Kalhuri, or Luri, and never copy Kurmanji into Zazaki. Keep overviewNote, grammarNote, and vocabularyNote very brief (1 short sentence each) for fast comparison.`,
      input: `Compare this ${sourceMeta ? sourceMeta.name : ''} phrase ONLY across these Kurdish dialects (${targetDialects.join(', ')}):\n"""${cleanText}"""`,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedLanguage: { type: 'string', enum: Object.keys(LANGUAGE_INFO) },
            overviewNote: { type: 'string' },
            comparisons: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  language: { type: 'string', enum: [...targetDialects] },
                  text: { type: 'string' },
                  latinScript: { type: 'string' },
                  latinPronunciation: { type: 'string' },
                  ipa: { type: 'string' },
                  grammarNote: { type: 'string' },
                  vocabularyNote: { type: 'string' },
                  confidence: { type: 'string', enum: ['high', 'moderate', 'uncertain'] },
                },
                required: ['language', 'text', 'latinPronunciation', 'grammarNote', 'vocabularyNote', 'confidence'],
              },
            },
          },
          required: ['detectedLanguage', 'overviewNote', 'comparisons'],
        },
      },
      store: false,
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(interaction.output_text, {});
    const allowedSet = new Set<string>(targetDialects);
    const rawList = Array.isArray(parsed.comparisons) ? parsed.comparisons : [];
    const filteredComparisons = rawList.filter(
      (item: unknown) =>
        item &&
        typeof item === 'object' &&
        allowedSet.has(String((item as Record<string, unknown>).language))
    );

    const payload = {
      sourceText: cleanText,
      sourceLanguage: safeSource,
      detectedLanguage: safeSource === 'auto' ? (parsed.detectedLanguage || 'en') : safeSource,
      overviewNote: parsed.overviewNote || '',
      comparisons: filteredComparisons,
    };
    dialectCache.set(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 5. Word-by-word Pronunciation Breakdown
app.post('/api/pronunciation-guide', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { text, language = 'ckb' } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim() || !VALID_LANG_CODES.has(language)) {
      res.status(400).json({ error: 'Please provide valid text and language.' });
      return;
    }
    const meta = LANGUAGE_INFO[language];
    const interaction = await createTextInteraction({
      model: PRIMARY_TRANSLATION_MODEL,
      system_instruction: `${CORE_LINGUISTIC_SYSTEM_PROMPT}\nProvide a precise word-by-word pronunciation and phonetic stress guide for learners.`,
      input: `Analyze pronunciation word-by-word for this ${meta.name} text:\n"""${text.trim().slice(0, 600)}"""`,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            fullLatin: { type: 'string' },
            fullIpa: { type: 'string' },
            rhythmNote: { type: 'string' },
            words: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  latin: { type: 'string' },
                  ipa: { type: 'string' },
                  meaning: { type: 'string' },
                  partOfSpeech: { type: 'string' },
                  tip: { type: 'string' },
                },
                required: ['word', 'latin', 'ipa', 'meaning'],
              },
            },
          },
          required: ['fullLatin', 'fullIpa', 'words'],
        },
      },
      store: false,
    });
    const parsed = parseJsonSafe<Record<string, unknown>>(interaction.output_text, {});
    res.json(parsed);
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 6. AI Text-to-Speech (Gemini 3.8 Flash Lite TTS via v1beta audioAi)
app.post('/api/tts', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { text, language = 'en', slow = false } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Text is required for speech playback.' });
      return;
    }
    const cleanText = text.trim().slice(0, 500);
    const meta = LANGUAGE_INFO[language] || LANGUAGE_INFO.en;

    const styleDesc = slow
      ? `Speak very slowly, gently, and clearly syllable-by-syllable for a language learner of ${meta.name}.`
      : `Speak naturally, warmly, and clearly in ${meta.name}.`;

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style: styleDesc,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: meta.voiceLang,
            voice: 'Kore',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Audio synthesis did not return data.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      isSynthetic: meta.isKurdish || language === 'fa',
      note: meta.isKurdish
        ? 'AI-synthesized voice approximation — verify subtle dialect vowels with the Latin/IPA guide.'
        : undefined,
    });
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 7. Audio Transcription (Voice input fallback via gemini-3.5-transcribe)
app.post('/api/transcribe', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { audioBase64, mimeType = 'audio/webm', languageHint = 'auto' } = req.body ?? {};
    if (typeof audioBase64 !== 'string' || !audioBase64) {
      res.status(400).json({ error: 'Audio data is required.' });
      return;
    }
    const safeMime = ['audio/webm', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/mpeg', 'audio/mp4'].includes(mimeType)
      ? mimeType
      : 'audio/webm';
    const hintMeta = VALID_LANG_CODES.has(languageHint) ? LANGUAGE_INFO[languageHint].name : 'Kurdish, English, Persian, Arabic, or Turkish';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        { type: 'audio', data: audioBase64, mime_type: safeMime },
        { type: 'text', text: `Transcribe this speech accurately in its original language and script (likely ${hintMeta}). Return only the transcribed text.` },
      ],
      store: false,
    });
    res.json({ text: (interaction.output_text || '').trim() });
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 8. OCR Image Extraction & Translation
app.post('/api/ocr', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { imageBase64, mimeType = 'image/jpeg', targetLang = 'en' } = req.body ?? {};
    if (typeof imageBase64 !== 'string' || !imageBase64 || !VALID_LANG_CODES.has(targetLang)) {
      res.status(400).json({ error: 'Valid image data and target language are required.' });
      return;
    }
    const safeMime = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mimeType)
      ? mimeType
      : 'image/jpeg';
    const targetMeta = LANGUAGE_INFO[targetLang];

    const interaction = await createTextInteraction({
      model: 'gemini-helium',
      system_instruction: `${CORE_LINGUISTIC_SYSTEM_PROMPT}\nExtract visible printed or handwritten text from the image accurately, detect its language, and translate it directly into ${targetMeta.name} (${targetMeta.script}).`,
      input: [
        { type: 'image', mime_type: safeMime, data: imageBase64 },
        { type: 'text', text: `Extract all visible text from this image and translate it into ${targetMeta.name}.` },
      ],
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            extractedText: { type: 'string' },
            detectedLanguage: { type: 'string', enum: Object.keys(LANGUAGE_INFO) },
            translation: { type: 'string' },
            latinPronunciation: { type: 'string' },
            ipa: { type: 'string' },
            notes: { type: 'string' },
          },
          required: ['extractedText', 'detectedLanguage', 'translation', 'latinPronunciation'],
        },
      },
      store: false,
    });
    const parsed = parseJsonSafe<Record<string, unknown>>(interaction.output_text, {});
    res.json(parsed);
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 9. Document / PDF Translation
app.post('/api/document', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { fileBase64, mimeType, textContent, fileName = 'document', targetLang = 'en', style = 'standard' } = req.body ?? {};
    if (!VALID_LANG_CODES.has(targetLang)) {
      res.status(400).json({ error: 'Invalid target language.' });
      return;
    }
    const targetMeta = LANGUAGE_INFO[targetLang];
    const safeStyle = typeof style === 'string' && STYLE_INSTRUCTIONS[style] ? style : 'standard';

    const inputBlocks = [];
    if (mimeType === 'application/pdf' && typeof fileBase64 === 'string' && fileBase64) {
      inputBlocks.push({
        type: 'document' as const,
        mime_type: 'application/pdf',
        data: fileBase64,
      });
      inputBlocks.push({
        type: 'text' as const,
        text: `Extract the text from this PDF document ("${String(fileName).slice(0, 80)}") and translate it accurately into ${targetMeta.name} (${targetMeta.script}) using ${safeStyle} style. Preserve paragraphs and headings.`,
      });
    } else if (typeof textContent === 'string' && textContent.trim()) {
      inputBlocks.push({
        type: 'text' as const,
        text: `Translate the following document ("${String(fileName).slice(0, 80)}") into ${targetMeta.name} (${targetMeta.script}) using ${safeStyle} style. Preserve formatting.\n\n${textContent.slice(0, 12000)}`,
      });
    } else {
      res.status(400).json({ error: 'Provide either a PDF file or text document content.' });
      return;
    }

    const interaction = await createTextInteraction({
      model: 'gemini-helium',
      system_instruction: CORE_LINGUISTIC_SYSTEM_PROMPT,
      input: inputBlocks,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedLanguage: { type: 'string', enum: Object.keys(LANGUAGE_INFO) },
            summary: { type: 'string' },
            extractedText: { type: 'string' },
            translation: { type: 'string' },
            latinPronunciation: { type: 'string' },
          },
          required: ['detectedLanguage', 'translation'],
        },
      },
      store: false,
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(interaction.output_text, {});
    res.json(parsed);
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

const VALID_CEFR_LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const CEFR_GUIDANCE: Record<string, string> = {
  A1: 'Beginner (A1): Use 1–2 very short, simple sentences with basic high-frequency everyday words. Ask one very easy question.',
  A2: 'Elementary (A2): Use 2 short, clear sentences about routine daily life with common expressions and simple follow-up questions.',
  B1: 'Intermediate (B1): Use natural everyday conversation (2–3 connected sentences) about familiar topics, opinions, and plans.',
  B2: 'Upper-Intermediate (B2): Use fluent, natural, moderately idiomatic speech (2–4 sentences) encouraging explanation and detail.',
  C1: 'Advanced (C1): Use rich, nuanced, expressive dialect phrasing with natural idioms and thought-provoking follow-ups.',
  C2: 'Mastery (C2): Use authentic native-level elegance, subtle cultural references, idioms, or proverbs appropriate to the dialect.',
};

const DIALECT_PERSONAS: Record<string, { name: string; nativeName: string; city: string; vibe: string }> = {
  ckb: { name: 'Rebaz', nativeName: 'ڕێباز', city: 'Slemani, Kurdistan', vibe: 'warm, cheerful, loves tea, Kurdish poetry, and mountains' },
  kmr: { name: 'Dilan', nativeName: 'Dîlan', city: 'Amed, Northern Kurdistan', vibe: 'friendly, witty, encouraging, loves Kurdish music and everyday stories' },
  hac: { name: 'Saman', nativeName: 'سامان', city: 'Hawraman, Kurdistan', vibe: 'kind, hospitable, calm, proud of Hawrami mountain life, orchards, and heritage' },
  zza: { name: 'Rojin', nativeName: 'Rojîn', city: 'Dêrsim, Northern Kurdistan', vibe: 'warm-hearted, curious, gentle, loves nature and Kurdish storytelling' },
  sdh: { name: 'Kardo', nativeName: 'کاردۆ', city: 'Kirmaşan, Eastern Kurdistan', vibe: 'generous, expressive, humorous, loves Kurdish food, hospitality, and family gatherings' },
  lki: { name: 'Payam', nativeName: 'پەیام', city: 'Lakistan / Kirmaşan, Eastern Kurdistan', vibe: 'warm, generous, proud of Laki poetry and mountain hospitality' },
  lrc: { name: 'Sherzad', nativeName: 'شێرزاد', city: 'Loristan, Eastern Kurdistan', vibe: 'down-to-earth, welcoming, proud of Kurdish-Luri roots, nature, and warm hospitality' },
  tly: { name: 'Anar', nativeName: 'أنار', city: 'Talysh coast', vibe: 'gentle, warm, loves the Caspian sea, forest mountains, tea, and everyday stories' },
  bal: { name: 'Zareen', nativeName: 'زرین', city: 'Balochistan', vibe: 'hospitable, poetic, kind, loves Balochi music, desert stars, and warm conversation' },
  glk: { name: 'Kaveh', nativeName: 'کاوه', city: 'Rasht, Gilan', vibe: 'cheerful, witty, welcoming, loves rain, Caspian food, markets, and tea' },
};

// 10. AI Kurdish Dialect Practice Chat (CEFR-leveled, warm human friend persona)
app.post('/api/practice-chat', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const {
      dialect = 'ckb',
      cefrLevel = 'A1',
      topic = 'Everyday conversation',
      messages = [],
      userMessage = '',
    } = req.body ?? {};

    if (!(PRACTICE_CHAT_CODES as readonly string[]).includes(dialect)) {
      res.status(400).json({ error: 'Please select a valid language or dialect.' });
      return;
    }
    const safeLevel = VALID_CEFR_LEVELS.has(cefrLevel) ? cefrLevel : 'A1';
    const cleanUserMsg = typeof userMessage === 'string' ? userMessage.trim().slice(0, 800) : '';
    if (!cleanUserMsg) {
      res.status(400).json({ error: 'Please enter a message to practice.' });
      return;
    }
    const safeTopic = typeof topic === 'string' && topic.trim() ? topic.trim().slice(0, 80) : 'Everyday conversation';
    const dialectMeta = LANGUAGE_INFO[dialect];
    const persona = DIALECT_PERSONAS[dialect] || DIALECT_PERSONAS.ckb;

    const history = Array.isArray(messages)
      ? messages
          .slice(-10)
          .filter(
            (m: unknown) =>
              m &&
              typeof m === 'object' &&
              ['user', 'assistant'].includes(String((m as Record<string, unknown>).role)) &&
              typeof (m as Record<string, unknown>).text === 'string'
          )
          .map((m: Record<string, unknown>) => ({
            role: m.role === 'assistant' ? persona.name : 'Friend',
            text: String(m.text).slice(0, 500),
          }))
      : [];

    const transcript = history.length
      ? history.map((h) => `${h.role}: ${h.text}`).join('\n')
      : '(First reply of the chat)';

    const interaction = await createTextInteraction({
      model: PRIMARY_TRANSLATION_MODEL,
      system_instruction: `${CORE_LINGUISTIC_SYSTEM_PROMPT}
You are ${persona.name} (${persona.nativeName}), a real ${dialectMeta.name}-speaking friend from ${persona.city} chatting casually with your friend who is practicing ${dialectMeta.name}. Your personality: ${persona.vibe}.

HOW TO SOUND TRULY HUMAN & PROUDLY KURDISH (NEVER ROBOTIC):
1. Reply ONLY in authentic, natural ${dialectMeta.name} (${dialectMeta.script}) — never switch to Sorani when chatting in Hawrami, Kalhuri, Luri, Kurmanji, or Zazaki!
2. Honor Kurdish identity authentically: ALWAYS refer to Eastern Kurdistan (Rojhelat / ڕۆژهەڵات), Southern Kurdistan (Bashur / باشوور), Northern Kurdistan (Bakur / باکوور), Western Kurdistan (Rojava / ڕۆژئاوا), and Kurdistan. NEVER say "Iranian Kurd", "Iranian", "Turkish Kurd", "Iraqi Kurd", "Syrian Kurd", or use Tehran as an example city — use Kurdish cities (e.g., Slemani, Hewlêr, Mehabad, Sine, Kirmaşan, Îlam, Hawraman, Amed, Dêrsim, Qamişlo, Loristan).
3. Talk like a real warm Kurdish friend texting over tea — NEVER say "I am an AI", "How can I assist you?", or "Let's practice together today."
4. React genuinely to what your friend actually shared (smile, show curiosity, share a tiny relatable thought of your own from daily life in ${persona.city} when natural), then ask at most ONE easy, natural follow-up question.
5. Use natural conversational warmth and dialect-authentic expressions fitting the chosen CEFR level: ${CEFR_GUIDANCE[safeLevel]}
6. Keep the flow loosely around "${safeTopic}", but follow the friend's lead naturally like a real chat.
7. Only include "correction" if the friend wrote in ${dialectMeta.name} AND made a clear grammar, spelling, or wrong-dialect mistake (e.g., using Sorani instead of Hawrami). Phrase "tip" warmly like a supportive friend ("A more natural way locals say this is..."). If their message is already good OR written in English/another language, return empty strings ("") for original, improved, and tip!
8. Give 2–3 short, natural "suggestedReplies" rooted in Kurdish daily life and geography (NEVER Tehran/Iranian framing) that a real person might text back in ${dialectMeta.name} at CEFR ${safeLevel}.`,
      input: `Chat so far:\n${transcript}\n\nYour friend just texted:\n"""${cleanUserMsg}"""\n\nReply warmly as ${persona.name} in natural ${dialectMeta.name} (CEFR ${safeLevel}).`,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description: `Warm, human reply as ${persona.name} ONLY in ${dialectMeta.name} native script.`,
            },
            latin: {
              type: 'string',
              description: 'Clear Latin romanization/pronunciation guide of the reply.',
            },
            englishTranslation: {
              type: 'string',
              description: 'Natural English translation of the reply.',
            },
            correction: {
              type: 'object',
              properties: {
                original: { type: 'string' },
                improved: { type: 'string' },
                tip: { type: 'string' },
              },
              required: ['original', 'improved', 'tip'],
            },
            suggestedReplies: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  text: { type: 'string' },
                  latin: { type: 'string' },
                  meaning: { type: 'string' },
                },
                required: ['text', 'latin', 'meaning'],
              },
            },
          },
          required: ['reply', 'latin', 'englishTranslation', 'suggestedReplies'],
        },
      },
      store: false,
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(interaction.output_text, {});
    if (!parsed.reply || typeof parsed.reply !== 'string') {
      res.status(502).json({ error: 'Could not send a reply right now. Please try again.' });
      return;
    }

    const rawCorr = parsed.correction as Record<string, unknown> | undefined;
    const tipLower = typeof rawCorr?.tip === 'string' ? rawCorr.tip.toLowerCase() : '';
    const isPraiseOnly =
      tipLower.includes('already correct') ||
      tipLower.includes('completely correct') ||
      tipLower.includes('no mistake') ||
      tipLower.includes('no error') ||
      tipLower.includes('perfect as');

    const correction =
      rawCorr &&
      !isPraiseOnly &&
      typeof rawCorr.improved === 'string' &&
      rawCorr.improved.trim() &&
      typeof rawCorr.tip === 'string' &&
      rawCorr.tip.trim()
        ? {
            original: String(rawCorr.original || cleanUserMsg),
            improved: rawCorr.improved.trim(),
            tip: rawCorr.tip.trim(),
          }
        : null;

    const suggestions = Array.isArray(parsed.suggestedReplies)
      ? parsed.suggestedReplies
          .slice(0, 3)
          .filter((s: unknown) => s && typeof s === 'object' && typeof (s as Record<string, unknown>).text === 'string')
          .map((s: Record<string, unknown>) => ({
            text: String(s.text),
            latin: String(s.latin || ''),
            meaning: String(s.meaning || ''),
          }))
      : [];

    res.json({
      reply: parsed.reply,
      latin: typeof parsed.latin === 'string' ? parsed.latin : '',
      englishTranslation: typeof parsed.englishTranslation === 'string' ? parsed.englishTranslation : '',
      correction,
      suggestedReplies: suggestions,
    });
  } catch (err) {
    const { status, message } = extractErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// Mount Vite in dev, serve dist/ in production
async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kurdify server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Kurdify server:', err);
  process.exit(1);
});
