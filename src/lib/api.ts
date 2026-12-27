import type {
  CEFRLevel,
  DatasetsResponse,
  DatasetRecord,
  DialectComparisonResponse,
  DictionaryEntry,
  LanguageCode,
  PracticeChatResponse,
  SourceLanguageCode,
  TranslationResult,
  TranslationStyle,
  WordBreakdown,
} from '../types';

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function translateText(
  params: {
    text: string;
    sourceLang: SourceLanguageCode;
    targetLang: LanguageCode;
    style: TranslationStyle;
    includeBreakdown?: boolean;
  },
  signal?: AbortSignal
): Promise<TranslationResult> {
  return postJson<TranslationResult>('/api/translate', params, signal);
}

export async function streamTranslateText(
  params: {
    text: string;
    sourceLang: SourceLanguageCode;
    targetLang: LanguageCode;
    style: TranslationStyle;
  },
  onDelta: (accumulated: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const res = await fetch('/api/translate/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    signal,
  });
  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Streaming translation failed.');
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n\n');
    buffer = lines.pop() || '';
    for (const chunk of lines) {
      const line = chunk.trim();
      if (!line.startsWith('data:')) continue;
      try {
        const parsed = JSON.parse(line.slice(5).trim());
        if (parsed.error) throw new Error(parsed.error);
        if (parsed.delta) {
          accumulated += parsed.delta;
          onDelta(accumulated);
        }
      } catch (e) {
        if (e instanceof Error && e.message) throw e;
      }
    }
  }
  return accumulated;
}

export function lookupDictionary(query: string, sourceLang: SourceLanguageCode = 'auto'): Promise<DictionaryEntry> {
  return postJson<DictionaryEntry>('/api/dictionary', { query, sourceLang });
}

export function compareDialects(
  text: string,
  sourceLang: SourceLanguageCode = 'auto',
  signal?: AbortSignal
): Promise<DialectComparisonResponse> {
  return postJson<DialectComparisonResponse>('/api/compare-dialects', { text, sourceLang }, signal);
}

export function getPronunciationGuide(
  text: string,
  language: LanguageCode
): Promise<{ fullLatin: string; fullIpa: string; rhythmNote?: string; words: WordBreakdown[] }> {
  return postJson('/api/pronunciation-guide', { text, language });
}

export function synthesizeSpeech(
  text: string,
  language: LanguageCode,
  slow = false
): Promise<{ audioBase64: string; mimeType: string; isSynthetic: boolean; note?: string }> {
  return postJson('/api/tts', { text, language, slow });
}

export function transcribeAudio(
  audioBase64: string,
  mimeType: string,
  languageHint: SourceLanguageCode
): Promise<{ text: string }> {
  return postJson('/api/transcribe', { audioBase64, mimeType, languageHint });
}

export function ocrTranslateImage(
  imageBase64: string,
  mimeType: string,
  targetLang: LanguageCode
): Promise<{
  extractedText: string;
  detectedLanguage: LanguageCode;
  translation: string;
  latinPronunciation: string;
  ipa?: string;
  notes?: string;
}> {
  return postJson('/api/ocr', { imageBase64, mimeType, targetLang });
}

export function translateDocument(params: {
  fileBase64?: string;
  mimeType?: string;
  textContent?: string;
  fileName: string;
  targetLang: LanguageCode;
  style: TranslationStyle;
}): Promise<{
  detectedLanguage: LanguageCode;
  summary?: string;
  extractedText?: string;
  translation: string;
  latinPronunciation?: string;
}> {
  return postJson('/api/document', params);
}

export function sendPracticeChat(
  params: {
    dialect: LanguageCode;
    cefrLevel: CEFRLevel;
    topic: string;
    messages: { role: 'user' | 'assistant'; text: string }[];
    userMessage: string;
  },
  signal?: AbortSignal
): Promise<PracticeChatResponse> {
  return postJson<PracticeChatResponse>('/api/practice-chat', params, signal);
}

export async function listDatasets(): Promise<DatasetsResponse> {
  const res = await fetch('/api/datasets');
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Could not load language datasets.');
  }
  return data as DatasetsResponse;
}

export async function uploadDataset(params: {
  fileName: string;
  content: string;
  name?: string;
  sourceLangHint?: string;
  targetLangHint?: string;
  variety?: string;
  county?: string;
  orthography?: string;
}): Promise<{ ok: boolean; dataset: DatasetRecord } & DatasetsResponse> {
  return postJson('/api/datasets/upload', params);
}

export async function deleteDataset(id: string): Promise<{ ok: boolean } & DatasetsResponse> {
  const res = await fetch(`/api/datasets/${encodeURIComponent(id)}`, { method: 'DELETE' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Could not remove dataset.');
  }
  return data as { ok: boolean } & DatasetsResponse;
}

