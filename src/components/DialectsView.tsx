import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Loader2, Search } from 'lucide-react';
import { AudioButton } from './AudioButton';
import { LanguageSelector } from './LanguageSelector';
import { KURDISH_LANGUAGES, getLanguage } from '../lib/languages';
import { compareDialects } from '../lib/api';
import type { DialectComparisonResponse, LanguageCode } from '../types';

interface DialectsViewProps {
  initialText?: string;
  onTranslateWithTarget: (text: string, targetLang: LanguageCode) => void;
}

const COMPARE_SUGGESTIONS = [
  'Good morning, how are you?',
  'I love my language and mountains.',
  'Thank you very much for your hospitality.',
  'Where is the nearest spring?',
];

const dialectResultCache = new Map<string, DialectComparisonResponse>();

export function DialectsView({ initialText, onTranslateWithTarget }: DialectsViewProps) {
  const [sourceLang, setSourceLang] = useState<LanguageCode>('en');
  const [text, setText] = useState(initialText || 'Good morning, how are you?');
  const [result, setResult] = useState<DialectComparisonResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sourceMeta = getLanguage(sourceLang);
  const targetDialectCount = sourceMeta.group === 'kurdish' ? KURDISH_LANGUAGES.length - 1 : KURDISH_LANGUAGES.length;

  const runCompare = async (input: string, lang: LanguageCode = sourceLang) => {
    const clean = input.trim();
    if (!clean) return;
    setText(clean);

    const cacheKey = `${lang}:${clean.toLowerCase()}`;
    const cached = dialectResultCache.get(cacheKey);
    if (cached) {
      abortRef.current?.abort();
      setResult(cached);
      setError(null);
      setLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const res = await compareDialects(clean, lang, controller.signal);
      if (controller.signal.aborted) return;
      dialectResultCache.set(cacheKey, res);
      setResult(res);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    if (initialText && initialText.trim()) {
      runCompare(initialText, sourceLang);
    }
    return () => abortRef.current?.abort();
  }, [initialText]);

  return (
    <div className="space-y-8">
      {/* Live Kurdish Dialect Comparison Tool */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
              Compare Kurdish dialects
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              Choose the language or dialect you are searching in, then compare it directly across the {sourceMeta.group === 'kurdish' ? 'other ' : ''}{targetDialectCount} Kurdish dialects.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start shrink-0 max-w-full rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 px-1">
            <span className="pl-2 text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">From</span>
            <LanguageSelector
              value={sourceLang}
              onChange={(val) => {
                if (val !== 'auto') {
                  setSourceLang(val);
                  setResult(null);
                  setError(null);
                }
              }}
              label="Search language or dialect"
              align="right"
            />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCompare(text, sourceLang);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              dir={sourceMeta.direction}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Enter a word or sentence in ${sourceMeta.name}…`}
              className={`w-full h-11 pl-10 pr-4 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#009639]/30 focus:border-[#009639] ${
                sourceMeta.direction === 'rtl' ? 'font-rtl-script' : ''
              }`}
            />
          </div>
          <button
            type="submit"
            disabled={!text.trim() || loading}
            className="h-11 px-5 rounded-xl bg-[#009639] text-white text-sm font-semibold hover:bg-[#007d30] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin inline mr-1.5" /> : null}
            Compare dialects
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="text-neutral-400">Try:</span>
          {COMPARE_SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSourceLang('en');
                runCompare(s, 'en');
              }}
              className="text-neutral-600 dark:text-neutral-300 hover:text-[#009639] hover:underline cursor-pointer"
            >
              {s}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#ED1C24]/10 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        {loading && (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#009639] dark:text-[#4ADE80]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Comparing across {targetDialectCount} Kurdish dialects…</span>
          </div>
        )}

        {result && (
          <div className={`space-y-4 pt-4 border-t border-neutral-100 dark:border-neutral-800 animate-fade-up transition-opacity duration-150 ${loading ? 'opacity-50' : 'opacity-100'}`}>
            {result.overviewNote && (
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {result.overviewNote}
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {result.comparisons.map((item) => {
                const meta = getLanguage(item.language);
                return (
                  <div
                    key={item.language}
                    className="rounded-xl bg-neutral-50/70 dark:bg-[#0F141E] border border-neutral-200/80 dark:border-neutral-800 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-neutral-800 dark:text-neutral-100">
                          {meta.name}
                        </span>
                        <span className="text-neutral-500 dark:text-neutral-400">
                          {item.confidence}
                        </span>
                      </div>

                      <div
                        dir={meta.direction}
                        className={`text-xl font-semibold text-neutral-900 dark:text-white leading-relaxed ${
                          meta.direction === 'rtl' ? 'font-rtl-script' : ''
                        }`}
                      >
                        {item.text}
                      </div>

                      {item.latinScript && item.latinScript !== item.text && (
                        <div className="text-xs text-neutral-600 dark:text-neutral-300">
                          {item.latinScript}
                        </div>
                      )}

                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {item.latinPronunciation}
                        {item.ipa ? <span className="font-mono-phonetic ml-1.5">{item.ipa}</span> : null}
                      </div>

                      <div className="pt-2 space-y-1 text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        <div><strong className="text-neutral-700 dark:text-neutral-300">Grammar:</strong> {item.grammarNote}</div>
                        <div><strong className="text-neutral-700 dark:text-neutral-300">Vocabulary:</strong> {item.vocabularyNote}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-neutral-200/60 dark:border-neutral-800">
                      <AudioButton text={item.text} language={item.language} latinFallback={item.latinPronunciation} size="sm" />
                      <button
                        type="button"
                        onClick={() => onTranslateWithTarget(result.sourceText, item.language)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#009639] dark:text-[#4ADE80] hover:underline cursor-pointer"
                      >
                        Open
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Reference Directory of All 7 Kurdish Varieties */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
          Kurdish writing systems &amp; regional profiles
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {KURDISH_LANGUAGES.map((lang) => (
            <div
              key={lang.code}
              className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="text-base font-bold text-neutral-900 dark:text-white">
                    {lang.name}
                  </h4>
                  <span className="text-[11px] font-mono-phonetic text-neutral-400">
                    {lang.code}
                  </span>
                </div>
                <div
                  dir={lang.direction}
                  className={`text-lg text-[#009639] dark:text-[#4ADE80] font-medium ${
                    lang.direction === 'rtl' ? 'font-rtl-script' : ''
                  }`}
                >
                  {lang.nativeName}
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {lang.description}
                </p>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 space-y-1 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <div><strong>Script:</strong> {lang.script} ({lang.direction.toUpperCase()})</div>
                  <div><strong>Regions:</strong> {lang.regions}</div>
                  <div><strong>Audio:</strong> {lang.audioNote}</div>
                </div>
              </div>

              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div
                    dir={lang.direction}
                    className={`text-sm font-medium text-neutral-900 dark:text-white truncate ${
                      lang.direction === 'rtl' ? 'font-rtl-script' : ''
                    }`}
                  >
                    {lang.sampleGreeting.text}
                  </div>
                  <div className="text-[11px] text-neutral-500">{lang.sampleGreeting.latin}</div>
                </div>
                <AudioButton
                  text={lang.sampleGreeting.text}
                  language={lang.code}
                  latinFallback={lang.sampleGreeting.latin}
                  size="sm"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
