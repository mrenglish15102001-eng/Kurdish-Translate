import type {
  AppSettings,
  ConversationMessage,
  HistoryItem,
  SavedDictionaryWord,
  SavedTranslation,
  TranslationResult,
} from '../types';

const KEYS = {
  saved: 'kurdify_saved_translations_v1',
  history: 'kurdify_history_v1',
  dictionary: 'kurdify_saved_dictionary_v1',
  settings: 'kurdify_settings_v1',
  conversation: 'kurdify_conversation_v1',
  cache: 'kurdify_tx_cache_v15',
  theme: 'kurdify_theme',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  defaultSourceLang: 'ckb',
  defaultTargetLang: 'en',
  defaultStyle: 'standard',
  showIpa: true,
  showLatinPronunciation: true,
  showDualScript: true,
  autoTranslate: true,
  autoSaveHistory: true,
  speechSpeed: 1,
  fontScale: 'normal',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadSavedTranslations(): SavedTranslation[] {
  return readJson<SavedTranslation[]>(KEYS.saved, []);
}

export function saveSavedTranslations(items: SavedTranslation[]): void {
  writeJson(KEYS.saved, items);
}

export function loadHistory(): HistoryItem[] {
  return readJson<HistoryItem[]>(KEYS.history, []);
}

export function saveHistory(items: HistoryItem[]): void {
  writeJson(KEYS.history, items.slice(0, 150));
}

export function loadSavedDictionary(): SavedDictionaryWord[] {
  return readJson<SavedDictionaryWord[]>(KEYS.dictionary, []);
}

export function saveSavedDictionary(items: SavedDictionaryWord[]): void {
  writeJson(KEYS.dictionary, items);
}

export function loadSettings(): AppSettings {
  const stored = readJson<Partial<AppSettings>>(KEYS.settings, {});
  const merged: AppSettings = { ...DEFAULT_SETTINGS, ...stored };
  if (!stored.defaultSourceLang || stored.defaultSourceLang === 'auto') {
    merged.defaultSourceLang = 'ckb';
    if (merged.defaultTargetLang === 'ckb') {
      merged.defaultTargetLang = 'en';
    }
  }
  return merged;
}

export function saveSettings(settings: AppSettings): void {
  writeJson(KEYS.settings, settings);
  if (settings.theme === 'dark') {
    localStorage.setItem(KEYS.theme, 'dark');
    document.documentElement.classList.add('dark');
  } else if (settings.theme === 'light') {
    localStorage.setItem(KEYS.theme, 'light');
    document.documentElement.classList.remove('dark');
  } else {
    localStorage.removeItem(KEYS.theme);
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', Boolean(prefersDark));
  }
}

export function loadConversation(): ConversationMessage[] {
  return readJson<ConversationMessage[]>(KEYS.conversation, []);
}

export function saveConversation(items: ConversationMessage[]): void {
  writeJson(KEYS.conversation, items.slice(-100));
}

// Fast client-side translation cache (LRU capped at 80 entries)
export function getCachedTranslation(key: string): TranslationResult | undefined {
  const cache = readJson<Record<string, TranslationResult>>(KEYS.cache, {});
  return cache[key];
}

export function setCachedTranslation(key: string, result: TranslationResult): void {
  const cache = readJson<Record<string, TranslationResult>>(KEYS.cache, {});
  const keys = Object.keys(cache);
  if (keys.length >= 80) {
    delete cache[keys[0]];
  }
  cache[key] = result;
  writeJson(KEYS.cache, cache);
}

export function clearTranslationCache(): void {
  try {
    localStorage.removeItem(KEYS.cache);
  } catch {
    // Ignore storage errors
  }
}

export function exportAllData(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Kurdify',
      savedTranslations: loadSavedTranslations(),
      savedDictionary: loadSavedDictionary(),
      history: loadHistory(),
      settings: loadSettings(),
    },
    null,
    2
  );
}

export function importAllData(jsonString: string): { ok: boolean; error?: string } {
  try {
    const parsed = JSON.parse(jsonString);
    if (Array.isArray(parsed.savedTranslations)) saveSavedTranslations(parsed.savedTranslations);
    if (Array.isArray(parsed.savedDictionary)) saveSavedDictionary(parsed.savedDictionary);
    if (Array.isArray(parsed.history)) saveHistory(parsed.history);
    if (parsed.settings && typeof parsed.settings === 'object') {
      saveSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Invalid backup file format.' };
  }
}

export function clearAllLocalData(): void {
  Object.values(KEYS).forEach((k) => {
    if (k !== KEYS.settings && k !== KEYS.theme) {
      localStorage.removeItem(k);
    }
  });
}
