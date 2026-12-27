import { useState } from 'react';
import { Search } from 'lucide-react';
import { AudioButton } from './AudioButton';
import { DAILY_WORDS, GRAMMAR_TOPICS, LEARNING_CATEGORIES, LEARNING_PHRASES } from '../data/learningData';
import { HAWRAMI_CATEGORIES, HAWRAMI_CORPUS } from '../data/hawramiCorpus';
import { KURDISH_LANGUAGES, getLanguage } from '../lib/languages';
import type { LanguageCode } from '../types';

export function LearningView() {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [hawramiCategory, setHawramiCategory] = useState<string>('All');
  const [hawramiQuery, setHawramiQuery] = useState('');
  const dayIndex = new Date().getDate() % DAILY_WORDS.length;
  const dailyWord = DAILY_WORDS[dayIndex];

  const phrases =
    selectedCategory === 'All'
      ? LEARNING_PHRASES
      : LEARNING_PHRASES.filter((p) => p.category === selectedCategory);

  const hq = hawramiQuery.trim().toLowerCase();
  const hawramiItems = HAWRAMI_CORPUS.filter((item) => {
    const catMatch = hawramiCategory === 'All' || item.category === hawramiCategory;
    if (!catMatch) return false;
    if (!hq) return true;
    return (
      item.english.toLowerCase().includes(hq) ||
      item.hawrami.toLowerCase().includes(hq) ||
      item.latin.toLowerCase().includes(hq)
    );
  });

  return (
    <div className="space-y-8">
      {/* Daily Kurdish Word Spotlight */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-6 sm:p-7 kurdify-motif-bg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-[#009639] dark:text-[#4ADE80]">
              Word of the day
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white tracking-tight font-rtl-script">
              {dailyWord.word}
            </h2>
            <p className="text-base font-medium text-neutral-700 dark:text-neutral-200">
              {dailyWord.meaning}
            </p>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              {dailyWord.note}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Phrasebook Across All 7 Kurdish Varieties */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-neutral-900 dark:text-white">
              Essential Kurdish phrases across seven varieties
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Compare pronunciation, script, and idioms side-by-side by topic.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', ...LEARNING_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#009639] text-white'
                  : 'bg-white dark:bg-[#131823] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:border-[#009639]/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {phrases.map((phrase) => (
            <div
              key={phrase.id}
              className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
                <h4 className="text-base font-semibold text-neutral-900 dark:text-white">
                  {phrase.english}
                </h4>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {phrase.category}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {KURDISH_LANGUAGES.map((lang) => {
                  const key = lang.code as 'ckb' | 'kmr' | 'hac' | 'zza' | 'sdh' | 'lki' | 'lrc';
                  const form = phrase[key];
                  if (!form) return null;
                  return (
                    <div
                      key={lang.code}
                      className="flex items-start justify-between gap-2 p-3 rounded-xl bg-neutral-50/70 dark:bg-[#0F141E] border border-neutral-100 dark:border-neutral-800/80"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                          {lang.shortName}
                        </div>
                        <div
                          dir={lang.direction}
                          className={`text-base font-medium text-neutral-900 dark:text-white ${
                            lang.direction === 'rtl' ? 'font-rtl-script' : ''
                          }`}
                        >
                          {form.text}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                          {form.latin}
                        </div>
                      </div>
                      <AudioButton text={form.text} language={lang.code} latinFallback={form.latin} size="sm" />
                    </div>
                  );
                })}
              </div>

              {phrase.note && (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Cultural note: {phrase.note}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Verified 100-Sentence Hawrami Reference Library */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-neutral-900 dark:text-white">
              Verified Hawrami self-introduction reference (100 sentences)
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Imported from your Hawrami PDF and active in the live translator for exact matches and grammar grounding.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={hawramiQuery}
              onChange={(e) => setHawramiQuery(e.target.value)}
              placeholder="Search Hawrami sentences…"
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-white dark:bg-[#131823] border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#009639]/30"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', ...HAWRAMI_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setHawramiCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                hawramiCategory === cat
                  ? 'bg-[#009639] text-white'
                  : 'bg-white dark:bg-[#131823] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:border-[#009639]/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800 max-h-[520px] overflow-y-auto">
          {hawramiItems.map((item) => (
            <div
              key={item.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                  {item.id}. {item.category}
                </div>
                <div className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                  {item.english}
                </div>
                <div dir="rtl" className="text-base font-semibold text-neutral-900 dark:text-white font-rtl-script">
                  {item.hawrami}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {item.latin}
                </div>
              </div>
              <AudioButton text={item.hawrami} language="hac" latinFallback={item.latin} size="sm" />
            </div>
          ))}
        </div>
      </div>

      {/* Grammar & Sound Shifts */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-neutral-900 dark:text-white">
          Grammar &amp; comparative linguistics
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {GRAMMAR_TOPICS.map((topic) => (
            <div
              key={topic.id}
              className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 space-y-3"
            >
              <h4 className="text-sm font-bold text-neutral-900 dark:text-white">{topic.title}</h4>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {topic.summary}
              </p>
              <div className="space-y-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                {topic.points.map((pt, idx) => (
                  <div key={idx} className="space-y-0.5 text-xs">
                    <div className="font-semibold text-neutral-800 dark:text-neutral-100">
                      {getLanguage(pt.variety as LanguageCode).shortName}
                    </div>
                    <div className="text-neutral-600 dark:text-neutral-400">{pt.detail}</div>
                    <div className="text-neutral-500 dark:text-neutral-400 font-mono-phonetic text-[11px]">
                      {pt.example}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
