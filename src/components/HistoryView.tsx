import { useState } from 'react';
import { ArrowUpRight, Bookmark, Clock, Search, Trash2 } from 'lucide-react';
import { getLanguage } from '../lib/languages';
import type { HistoryItem } from '../types';

interface HistoryViewProps {
  history: HistoryItem[];
  onClearHistory: () => void;
  onRemoveItem: (id: string) => void;
  onOpenItem: (item: HistoryItem) => void;
  onSaveItem: (item: HistoryItem) => void;
}

export function HistoryView({
  history,
  onClearHistory,
  onRemoveItem,
  onOpenItem,
  onSaveItem,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const items = history.filter(
    (h) =>
      !q ||
      h.sourceText.toLowerCase().includes(q) ||
      h.translation.toLowerCase().includes(q) ||
      h.latinPronunciation.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search translation history…"
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-[#131823] border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#009639]/30"
          />
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-[#ED1C24] hover:bg-[#ED1C24]/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear all history
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-12 text-center space-y-2">
          <Clock className="w-6 h-6 text-neutral-400 mx-auto" />
          <p className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
            No translation history yet
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Your recent translations appear here automatically for quick reuse.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800">
          {items.map((item) => {
            const srcMeta = getLanguage(item.sourceLanguage);
            const tgtMeta = getLanguage(item.targetLanguage);
            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-neutral-50/70 dark:hover:bg-neutral-800/30 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {srcMeta.shortName} → {tgtMeta.shortName} · {item.style} ·{' '}
                    {new Date(item.timestamp).toLocaleString()}
                  </div>
                  <div
                    dir={srcMeta.direction}
                    className={`text-sm text-neutral-600 dark:text-neutral-300 truncate ${
                      srcMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                    }`}
                  >
                    {item.sourceText}
                  </div>
                  <div
                    dir={tgtMeta.direction}
                    className={`text-base font-semibold text-neutral-900 dark:text-white truncate ${
                      tgtMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                    }`}
                  >
                    {item.translation}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSaveItem(item)}
                    title="Save translation"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-neutral-400 hover:text-[#B45309] dark:hover:text-[#F7C843] hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenItem(item)}
                    title="Open in translator"
                    className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    Reuse
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    title="Delete entry"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-neutral-400 hover:text-[#ED1C24] hover:bg-[#ED1C24]/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
