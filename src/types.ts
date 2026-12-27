export type LanguageCode =
  | 'ckb' // Sorani Kurdish
  | 'kmr' // Kurmanji Kurdish
  | 'hac' // Hawrami Kurdish
  | 'zza' // Zazaki
  | 'sdh' // Kalhuri Kurdish
  | 'lki' // Laki Kurdish
  | 'lrc' // Luri
  | 'tly' // Talysh
  | 'bal' // Balochi
  | 'glk' // Gilaki
  | 'en'  // English
  | 'fa'  // Persian / Farsi
  | 'ar'  // Arabic
  | 'tr'; // Turkish

export type SourceLanguageCode = LanguageCode | 'auto';

export type TranslationStyle =
  | 'standard'
  | 'natural'
  | 'formal'
  | 'academic'
  | 'professional'
  | 'literary'
  | 'simple';

export type ScriptDirection = 'ltr' | 'rtl';

export type AudioSupportTier = 'native_browser' | 'ai_synthesized' | 'phonetic_first';

export interface LanguageConfig {
  code: LanguageCode;
  name: string;
  nativeName: string;
  shortName: string;
  group: 'kurdish' | 'regional' | 'international';
  script: string;
  direction: ScriptDirection;
  supportsDualScript?: boolean;
  browserVoiceLang: string;
  audioTier: AudioSupportTier;
  audioNote: string;
  regions: string;
  isoLabel: string;
  description: string;
  sampleGreeting: {
    text: string;
    latin: string;
    meaning: string;
  };
}

export interface TranslationAlternative {
  text: string;
  latinPronunciation: string;
  register?: string;
  note?: string;
}

export interface WordBreakdown {
  word: string;
  latin: string;
  ipa: string;
  meaning: string;
  partOfSpeech?: string;
  tip?: string;
}

export interface TranslationResult {
  sourceText: string;
  sourceLanguage: SourceLanguageCode;
  detectedLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  style: TranslationStyle;
  translation: string;
  latinScript?: string; // For Hawrami/Kalhuri dual-script rendering
  latinPronunciation: string;
  ipa?: string;
  wordByWord?: WordBreakdown[];
  alternatives?: TranslationAlternative[];
  notes?: string;
  isDirectPair: boolean;
  confidence: 'verified' | 'high' | 'moderate' | 'uncertain';
  fallbackNote?: string;
  scriptLabel: string;
  audioLimitationNote?: string;
  timestamp: number;
  cached?: boolean;
}

export interface DictionaryLanguageForm {
  language: LanguageCode;
  word: string;
  latinScript?: string;
  latinPronunciation: string;
  ipa?: string;
  note?: string;
  verified: boolean;
}

export interface VerbConjugation {
  tense: string;
  form: string;
  latin: string;
  example?: string;
}

export interface DictionaryExample {
  original: string;
  latin: string;
  translation: string;
  context?: string;
}

export interface DictionaryEntry {
  query: string;
  detectedLanguage: LanguageCode;
  sourceType: 'verified' | 'ai_suggested' | 'mixed';
  verificationNote: string;
  partOfSpeech: string;
  mainMeaning: string;
  alternativeMeanings: string[];
  definition: string;
  latinPronunciation: string;
  ipa?: string;
  singular?: string;
  plural?: string;
  conjugations?: VerbConjugation[];
  synonyms: string[];
  antonyms: string[];
  relatedExpressions: { expression: string; latin?: string; meaning: string }[];
  examples: DictionaryExample[];
  formalVsInformal?: string;
  regionalVariations?: string;
  commonUsage?: string;
  translationsByLanguage: DictionaryLanguageForm[];
}

export interface DialectComparisonItem {
  language: LanguageCode;
  text: string;
  latinScript?: string;
  latinPronunciation: string;
  ipa?: string;
  grammarNote: string;
  vocabularyNote: string;
  confidence: 'verified' | 'high' | 'moderate' | 'uncertain';
}

export interface DialectComparisonResponse {
  sourceText: string;
  sourceLanguage: SourceLanguageCode;
  detectedLanguage: LanguageCode;
  comparisons: DialectComparisonItem[];
  overviewNote: string;
}

export interface SavedTranslation {
  id: string;
  sourceText: string;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  translation: string;
  latinPronunciation: string;
  ipa?: string;
  style: TranslationStyle;
  confidence: 'verified' | 'high' | 'moderate' | 'uncertain';
  notes?: string;
  category?: string;
  createdAt: number;
}

export interface HistoryItem {
  id: string;
  sourceText: string;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  translation: string;
  latinPronunciation: string;
  ipa?: string;
  style: TranslationStyle;
  timestamp: number;
}

export interface SavedDictionaryWord {
  id: string;
  entry: DictionaryEntry;
  savedAt: number;
}

export interface ConversationMessage {
  id: string;
  speaker: 'A' | 'B';
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  originalText: string;
  translatedText: string;
  latinPronunciation: string;
  ipa?: string;
  timestamp: number;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  defaultSourceLang: SourceLanguageCode;
  defaultTargetLang: LanguageCode;
  defaultStyle: TranslationStyle;
  showIpa: boolean;
  showLatinPronunciation: boolean;
  showDualScript: boolean;
  autoTranslate: boolean;
  autoSaveHistory: boolean;
  speechSpeed: number; // 0.75 - 1.25
  fontScale: 'normal' | 'large';
}

export type NavSection =
  | 'translate'
  | 'dialects'
  | 'chat'
  | 'pronunciation'
  | 'conversation'
  | 'learning'
  | 'history'
  | 'settings'
  | 'dictionary'
  | 'saved';

export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface PracticeChatSuggestion {
  text: string;
  latin: string;
  meaning: string;
}

export interface PracticeChatCorrection {
  original: string;
  improved: string;
  tip: string;
}

export interface PracticeChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  latin?: string;
  englishTranslation?: string;
  correction?: PracticeChatCorrection | null;
  suggestedReplies?: PracticeChatSuggestion[];
  timestamp: number;
}

export interface PracticeChatResponse {
  reply: string;
  latin: string;
  englishTranslation: string;
  correction?: PracticeChatCorrection | null;
  suggestedReplies: PracticeChatSuggestion[];
}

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

export interface DatasetsResponse {
  datasets: DatasetRecord[];
  totalRows: number;
  coverageByLanguage: Record<string, number>;
}
