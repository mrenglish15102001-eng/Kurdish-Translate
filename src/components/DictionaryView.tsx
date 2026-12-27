import { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, Loader2, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { AudioButton } from './AudioButton';
import { lookupDictionary } from '../lib/api';
import { getLanguage } from '../lib/languages';
import { VERIFIED_LEXICON, findVerifiedLexiconMatch, verifiedRecordToDictionaryEntry } from '../data/verifiedLexicon';
import type { DictionaryEntry, LanguageCode, SourceLanguageCode } from '../types';

interface DictionaryViewProps {
  initialQuery?: string;
  onSaveWord: (entry: DictionaryEntry) => void;
  isWordSaved: (query: string) => boolean;
}

export function DictionaryView({ initialQuery, onSaveWord, isWordSaved }: DictionaryViewProps) {
  const [query, setQuery] = useState(initialQuery || '');
  const [sourceLang, setSourceLang] = useState<SourceLanguageCode>('auto');
  const [entry, setEntry] = useState<DictionaryEntry | null>(() => {
    if (initialQuery) {
      const m = findVerifiedLexiconMatch(initialQuery);
      return m ? verifiedRecordToDictionaryEntry(m) : null;
    }
    return verifiedRecordToDictionaryEntry(VERIFIED_LEXICON[0]); // Show "Water" immediately as a rich verified reference
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioNote, setAudioNote] = useState<string | null>(null);

  const runLookup = async (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setQuery(clean);
    setError(null);
    setAudioNote(null);

    const verifiedMatch = findVerifiedLexiconMatch(clean);
    if (verifiedMatch) {
      setEntry(verifiedRecordToDictionaryEntry(verifiedMatch));
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await lookupDictionary(clean, sourceLang);
      setEntry(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dictionary lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      runLookup(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const saved = entry ? isWordSaved(entry.query) : false;

  const kurdishEntries = entry?.translationsByLanguage.filter(
    (t) => getLanguage(t.language as LanguageCode).group === 'kurdish'
  );
  const intlEntries = entry?.translationsByLanguage.filter(
    (t) => getLanguage(t.language as LanguageCode).group === 'international'
  );

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-4 sm:p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runLookup(query);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a word in Kurdish, English, Persian, Arabic, or Turkish…"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#009639]/30 focus:border-[#009639]"
            />
          </div>
          <select
            value={sourceLang}
            onChange={(e) => setSourceLang(e.target.value as SourceLanguageCode)}
            className="h-11 px-3 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 focus:outline-none cursor-pointer"
          >
            <option value="auto">Auto detect</option>
            <option value="en">English</option>
            <option value="ckb">Sorani</option>
            <option value="kmr">Kurmanji</option>
            <option value="hac">Hawrami</option>
            <option value="zza">Zazaki</option>
            <option value="sdh">Kalhuri</option>
            <option value="lrc">Luri</option>
            <option value="fa">Persian</option>
            <option value="ar">Arabic</option>
            <option value="tr">Turkish</option>
          </select>
          <button
            type="submit"
            disabled={!query.trim() || loading}
            className="h-11 px-5 rounded-xl bg-[#009639] text-white text-sm font-semibold hover:bg-[#007d30] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin inline mr-1" /> : null}
            Search
          </button>
        </form>

        {/* Quick Verified Core Lexicon Links */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
          <span className="text-neutral-400">Verified core lexicon:</span>
          {VERIFIED_LEXICON.slice(0, 10).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => runLookup(item.english)}
              className={`hover:underline cursor-pointer capitalize ${
                entry?.query.toLowerCase() === item.english
                  ? 'text-[#009639] dark:text-[#4ADE80] font-semibold'
                  : 'text-neutral-600 dark:text-neutral-300'
              }`}
            >
              {item.english}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#ED1C24]/10 border border-[#ED1C24]/25 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
          {error}
        </div>
      )}

      {loading && (
        <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200 dark:border-neutral-800 p-6 space-y-3">
          <div className="h-7 w-48 rounded bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
          <div className="h-4 w-full max-w-md rounded bg-neutral-200/70 dark:bg-neutral-800/70 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-20 rounded-xl bg-neutral-100 dark:bg-neutral-900 animate-pulse" />
            ))}
          </div>
        </div>
      )}

      {!loading && entry && (
        <div className="space-y-6 animate-fade-up">
          {/* Headword Card */}
          <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-[#009639] dark:text-[#4ADE80]">
                    {entry.sourceType === 'verified' ? (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    )}
                    {entry.sourceType === 'verified'
                      ? 'Verified Kurdify Lexicon'
                      : 'AI-Generated Suggestion'}
                  </span>
                  <span className="text-neutral-300 dark:text-neutral-600" aria-hidden="true">·</span>
                  <span className="text-neutral-600 dark:text-neutral-400">{entry.partOfSpeech}</span>
                  {entry.ipa && (
                    <>
                      <span className="text-neutral-300 dark:text-neutral-600" aria-hidden="true">·</span>
                      <span className="font-mono-phonetic text-neutral-500 dark:text-neutral-400">
                        {entry.ipa}
                      </span>
                    </>
                  )}
                </div>

                <h2 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
                  {entry.mainMeaning}
                </h2>

                {entry.latinPronunciation && (
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    Pronunciation: <span className="text-neutral-800 dark:text-neutral-200 font-medium">{entry.latinPronunciation}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <AudioButton
                  text={entry.query}
                  language={entry.detectedLanguage}
                  showSlow
                  onStatusNote={setAudioNote}
                />
                <button
                  type="button"
                  onClick={() => onSaveWord(entry)}
                  className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    saved
                      ? 'border-[#F7C843] bg-[#F7C843]/15 text-[#92400E] dark:text-[#F7C843]'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                  {saved ? 'Saved offline' : 'Save word'}
                </button>
              </div>
            </div>

            <p className="text-sm sm:text-base text-neutral-700 dark:text-neutral-200 leading-relaxed max-w-3xl">
              {entry.definition}
            </p>

            {entry.alternativeMeanings.length > 0 && (
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                <span className="font-semibold text-neutral-700 dark:text-neutral-200">Other meanings:</span>{' '}
                {entry.alternativeMeanings.join(' · ')}
              </div>
            )}

            <p className="text-xs text-neutral-500 dark:text-neutral-400 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              {entry.verificationNote}
            </p>
            {audioNote && (
              <p className="text-xs text-amber-700 dark:text-amber-300">{audioNote}</p>
            )}
          </div>

          {/* All 6 Kurdish Varieties */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
              Kurdish languages &amp; dialects
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {kurdishEntries?.map((item) => {
                const meta = getLanguage(item.language);
                return (
                  <div
                    key={item.language}
                    className="rounded-xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                          {meta.name}
                        </span>
                        {item.verified ? (
                          <span className="inline-flex items-center gap-1 text-[#009639] dark:text-[#4ADE80]">
                            <CheckCircle2 className="w-3 h-3" />
                            Verified
                          </span>
                        ) : (
                          <span className="text-neutral-400">AI suggestion</span>
                        )}
                      </div>

                      <div
                        dir={meta.direction}
                        className={`text-2xl font-semibold text-neutral-900 dark:text-white ${
                          meta.direction === 'rtl' ? 'font-rtl-script' : ''
                        }`}
                      >
                        {item.word}
                      </div>

                      {item.latinScript && item.latinScript !== item.word && (
                        <div className="text-xs text-neutral-600 dark:text-neutral-300">
                          Latin script: {item.latinScript}
                        </div>
                      )}

                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {item.latinPronunciation}
                        {item.ipa ? (
                          <span className="font-mono-phonetic ml-2">{item.ipa}</span>
                        ) : null}
                      </div>

                      {item.note && (
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug pt-1">
                          {item.note}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800/80">
                      <span className="text-[11px] text-neutral-400">{meta.script}</span>
                      <AudioButton text={item.word} language={item.language} latinFallback={item.latinPronunciation} size="sm" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 International Languages */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
              International languages
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {intlEntries?.map((item) => {
                const meta = getLanguage(item.language);
                return (
                  <div
                    key={item.language}
                    className="rounded-xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-4 flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                        {meta.name}
                      </div>
                      <div
                        dir={meta.direction}
                        className={`text-xl font-semibold text-neutral-900 dark:text-white ${
                          meta.direction === 'rtl' ? 'font-rtl-script' : ''
                        }`}
                      >
                        {item.word}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {item.latinPronunciation}
                        {item.ipa ? <span className="font-mono-phonetic ml-1.5">{item.ipa}</span> : null}
                      </div>
                    </div>
                    <div className="flex justify-end pt-2 border-t border-neutral-100 dark:border-neutral-800">
                      <AudioButton text={item.word} language={item.language} size="sm" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Grammar, Examples, Synonyms, Regional Variations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 space-y-4">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                Usage &amp; dialect notes
              </h3>
              {(entry.singular || entry.plural) && (
                <div className="text-xs text-neutral-600 dark:text-neutral-300">
                  {entry.singular && <span>Singular: <strong>{entry.singular}</strong></span>}
                  {entry.singular && entry.plural && <span className="mx-2">·</span>}
                  {entry.plural && <span>Plural: <strong>{entry.plural}</strong></span>}
                </div>
              )}
              {entry.commonUsage && (
                <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  {entry.commonUsage}
                </p>
              )}
              {entry.regionalVariations && (
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1">
                    Regional &amp; dialect variations
                  </div>
                  <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    {entry.regionalVariations}
                  </p>
                </div>
              )}
              {entry.formalVsInformal && (
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1">
                    Formal &amp; informal usage
                  </div>
                  <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    {entry.formalVsInformal}
                  </p>
                </div>
              )}
              {(entry.synonyms.length > 0 || entry.antonyms.length > 0) && (
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1 text-xs">
                  {entry.synonyms.length > 0 && (
                    <div className="text-neutral-600 dark:text-neutral-300">
                      <span className="font-semibold text-neutral-800 dark:text-neutral-100">Synonyms:</span>{' '}
                      {entry.synonyms.join(' · ')}
                    </div>
                  )}
                  {entry.antonyms.length > 0 && (
                    <div className="text-neutral-600 dark:text-neutral-300">
                      <span className="font-semibold text-neutral-800 dark:text-neutral-100">Antonyms:</span>{' '}
                      {entry.antonyms.join(' · ')}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 space-y-4">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                Example sentences
              </h3>
              {entry.examples.length === 0 ? (
                <p className="text-sm text-neutral-500">No examples listed for this term yet.</p>
              ) : (
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {entry.examples.map((ex, i) => (
                    <div key={i} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="text-sm font-medium text-neutral-900 dark:text-white font-rtl-script">
                        {ex.original}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {ex.latin}
                        {ex.context ? ` · ${ex.context}` : ''}
                      </div>
                      <div className="text-xs text-neutral-700 dark:text-neutral-300">
                        {ex.translation}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {entry.conjugations && entry.conjugations.length > 0 && (
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
                  <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    Verb conjugations
                  </div>
                  <div className="space-y-1.5">
                    {entry.conjugations.map((c, idx) => (
                      <div key={idx} className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="text-neutral-500 dark:text-neutral-400">{c.tense}</span>
                        <span className="font-medium text-neutral-900 dark:text-white">
                          {c.form} <span className="text-neutral-500 font-normal">({c.latin})</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {entry.relatedExpressions.length > 0 && (
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
                  <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    Related expressions
                  </div>
                  {entry.relatedExpressions.map((expr, idx) => (
                    <div key={idx} className="text-xs text-neutral-700 dark:text-neutral-300">
                      <span className="font-semibold text-neutral-900 dark:text-white">{expr.expression}</span>
                      {expr.latin ? ` (${expr.latin})` : ''} — {expr.meaning}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
