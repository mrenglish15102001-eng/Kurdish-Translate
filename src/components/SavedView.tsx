import { useState } from 'react';
import { ArrowUpRight, Bookmark, BookOpen, Search, Trash2 } from 'lucide-react';
import { AudioButton } from './AudioButton';
import { getLanguage } from '../lib/languages';
import type { LanguageCode, SavedDictionaryWord, SavedTranslation } from '../types';

interface SavedViewProps {
  savedTranslations: SavedTranslation[];
  savedDictionary: SavedDictionaryWord[];
  onRemoveTranslation: (id: string) => void;
  onRemoveDictionaryWord: (id: string) => void;
  onOpenTranslation: (item: SavedTranslation) => void;
  onOpenDictionaryWord: (query: string) => void;
}

export function SavedView({
  savedTranslations,
  savedDictionary,
  onRemoveTranslation,
  onRemoveDictionaryWord,
  onOpenTranslation,
  onOpenDictionaryWord,
}: SavedViewProps) {
  const [tab, setTab] = useState<'translations' | 'dictionary'>('translations');
  const [filter, setFilter] = useState('');

  const q = filter.trim().toLowerCase();
  const filteredTranslations = savedTranslations.filter(
    (item) =>
      !q ||
      item.sourceText.toLowerCase().includes(q) ||
      item.translation.toLowerCase().includes(q) ||
      item.latinPronunciation.toLowerCase().includes(q)
  );
  const filteredWords = savedDictionary.filter(
    (item) =>
      !q ||
      item.entry.query.toLowerCase().includes(q) ||
      item.entry.mainMeaning.toLowerCase().includes(q) ||
      item.entry.definition.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-[#131823] border border-neutral-200 dark:border-neutral-800">
          <button
            type="button"
            onClick={() => setTab('translations')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'translations'
                ? 'bg-white dark:bg-[#1F2736] text-neutral-900 dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            Translations ({savedTranslations.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('dictionary')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'dictionary'
                ? 'bg-white dark:bg-[#1F2736] text-neutral-900 dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            Offline Dictionary ({savedDictionary.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter saved items…"
            className="w-full h-9 pl-8 pr-3 rounded-lg bg-white dark:bg-[#131823] border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#009639]/30"
          />
        </div>
      </div>

      {tab === 'translations' && (
        <div className="space-y-3">
          {filteredTranslations.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-12 text-center space-y-2">
              <Bookmark className="w-6 h-6 text-neutral-400 mx-auto" />
              <p className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
                No saved translations yet
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Save any translation to keep it available offline on this device.
              </p>
            </div>
          ) : (
            filteredTranslations.map((item) => {
              const srcMeta = getLanguage(item.sourceLanguage);
              const tgtMeta = getLanguage(item.targetLanguage);
              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span>
                      {srcMeta.shortName} → {tgtMeta.shortName} · {item.style} ·{' '}
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenTranslation(item)}
                        title="Open in translator"
                        className="h-8 px-2 inline-flex items-center gap-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveTranslation(item.id)}
                        title="Remove"
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-[#ED1C24]/10 text-neutral-400 hover:text-[#ED1C24] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div
                      dir={srcMeta.direction}
                      className={`text-sm text-neutral-600 dark:text-neutral-300 ${
                        srcMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                      }`}
                    >
                      {item.sourceText}
                    </div>
                    <div className="space-y-1">
                      <div
                        dir={tgtMeta.direction}
                        className={`text-lg font-semibold text-neutral-900 dark:text-white ${
                          tgtMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                        }`}
                      >
                        {item.translation}
                      </div>
                      {item.latinPronunciation && (
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                          {item.latinPronunciation}
                        </div>
                      )}
                      <AudioButton text={item.translation} language={item.targetLanguage} size="sm" />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'dictionary' && (
        <div className="space-y-3">
          {filteredWords.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-12 text-center space-y-2">
              <BookOpen className="w-6 h-6 text-neutral-400 mx-auto" />
              <p className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
                Your offline dictionary is empty
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Save entries from the Dictionary section to study them offline across all 14 languages.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredWords.map(({ id, entry }) => (
                <div
                  key={id}
                  className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {entry.partOfSpeech} · {entry.sourceType === 'verified' ? 'Verified' : 'AI suggestion'}
                      </div>
                      <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
                        {entry.mainMeaning}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenDictionaryWord(entry.query)}
                        className="h-8 px-2 text-xs text-[#009639] hover:underline cursor-pointer"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveDictionaryWord(id)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-neutral-400 hover:text-[#ED1C24] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2">
                    {entry.definition}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs pt-2 border-t border-neutral-100 dark:border-neutral-800">
                    {entry.translationsByLanguage
                      .filter((t) => ['ckb', 'kmr', 'hac', 'zza'].includes(t.language))
                      .map((t) => (
                        <span key={t.language} className="text-neutral-700 dark:text-neutral-200">
                          <span className="text-neutral-400">{getLanguage(t.language as LanguageCode).shortName}:</span>{' '}
                          <span className="font-medium font-rtl-script">{t.word}</span>
                        </span>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
