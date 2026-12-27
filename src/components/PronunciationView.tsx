import { useState } from 'react';
import { Loader2, Volume2 } from 'lucide-react';
import { AudioButton } from './AudioButton';
import { LanguageSelector } from './LanguageSelector';
import { LANGUAGES, getLanguage } from '../lib/languages';
import { getPronunciationGuide } from '../lib/api';
import type { LanguageCode, WordBreakdown } from '../types';

export function PronunciationView() {
  const [language, setLanguage] = useState<LanguageCode>('ckb');
  const [text, setText] = useState('بەیانی باش، هیوادارم ڕۆژێکی خۆشت هەبێت');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioNote, setAudioNote] = useState<string | null>(null);
  const [result, setResult] = useState<{
    fullLatin: string;
    fullIpa: string;
    rhythmNote?: string;
    words: WordBreakdown[];
  } | null>(null);

  const meta = getLanguage(language);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    setAudioNote(null);
    try {
      const data = await getPronunciationGuide(text.trim(), language);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pronunciation analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Input */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
              Pronunciation &amp; Phonetics Studio
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
              Inspect word-by-word Latin romanization, IPA transcription, and normal or slow audio playback.
            </p>
          </div>
          <LanguageSelector
            value={language}
            onChange={(v) => {
              if (v !== 'auto') {
                setLanguage(v);
                setText(getLanguage(v).sampleGreeting.text);
                setResult(null);
              }
            }}
            align="right"
          />
        </div>

        <form onSubmit={handleAnalyze} className="space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            dir={meta.direction}
            rows={3}
            placeholder="Enter a word or phrase to break down phonetically…"
            className={`w-full p-4 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-lg text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#009639]/30 focus:border-[#009639] ${
              meta.direction === 'rtl' ? 'font-rtl-script' : ''
            }`}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AudioButton
                text={text}
                language={language}
                label="Listen"
                showSlow
                onStatusNote={setAudioNote}
              />
            </div>
            <button
              type="submit"
              disabled={!text.trim() || loading}
              className="h-10 px-5 rounded-xl bg-[#009639] text-white text-sm font-semibold hover:bg-[#007d30] disabled:opacity-40 transition-colors cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin inline mr-1.5" /> : null}
              Analyze pronunciation
            </button>
          </div>
        </form>

        <p className="text-xs text-neutral-500 dark:text-neutral-400 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          Voice note for {meta.name}: {meta.audioNote}
        </p>

        {audioNote && (
          <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40 rounded-lg px-3 py-2">
            {audioNote}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-[#ED1C24]/10 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}
      </div>

      {/* Results Breakdown */}
      {result && (
        <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 sm:p-6 space-y-5 animate-fade-up">
          <div className="space-y-1.5">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">Full phonetic guide</div>
            <div className="text-xl font-semibold text-neutral-900 dark:text-white">
              {result.fullLatin}
            </div>
            <div className="text-sm font-mono-phonetic text-[#009639] dark:text-[#4ADE80]">
              {result.fullIpa}
            </div>
            {result.rhythmNote && (
              <p className="text-xs text-neutral-600 dark:text-neutral-300 pt-1">{result.rhythmNote}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-4 border-t border-neutral-100 dark:border-neutral-800">
            {result.words.map((w, i) => (
              <div
                key={i}
                className="rounded-xl bg-neutral-50/70 dark:bg-[#0F141E] border border-neutral-200/80 dark:border-neutral-800 p-4 flex flex-col justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      dir={meta.direction}
                      className={`text-xl font-semibold text-neutral-900 dark:text-white ${
                        meta.direction === 'rtl' ? 'font-rtl-script' : ''
                      }`}
                    >
                      {w.word}
                    </span>
                    <AudioButton text={w.word} language={language} latinFallback={w.latin} size="sm" />
                  </div>
                  <div className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
                    {w.latin}
                  </div>
                  <div className="text-xs font-mono-phonetic text-neutral-500 dark:text-neutral-400">
                    {w.ipa}
                  </div>
                  <div className="text-xs text-neutral-600 dark:text-neutral-300 pt-1">
                    {w.meaning}
                    {w.partOfSpeech ? ` · ${w.partOfSpeech}` : ''}
                  </div>
                  {w.tip && (
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug pt-0.5">
                      Tip: {w.tip}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Honest Audio Support Matrix */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-[#009639]" />
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Voice playback transparency across all 14 languages
          </h3>
        </div>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Kurdify clearly distinguishes native voices from AI-synthesized approximations so you always know when to rely on phonetic guidance.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                <th className="py-2 pr-4 font-semibold">Language</th>
                <th className="py-2 pr-4 font-semibold">Script</th>
                <th className="py-2 pr-4 font-semibold">Voice Type</th>
                <th className="py-2 font-semibold">Guidance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/70">
              {LANGUAGES.map((l) => (
                <tr key={l.code}>
                  <td className="py-2.5 pr-4 font-medium text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                    {l.name}
                  </td>
                  <td className="py-2.5 pr-4 text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
                    {l.direction.toUpperCase()}
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-neutral-700 dark:text-neutral-300">
                    {l.audioTier === 'native_browser'
                      ? 'Native voice'
                      : l.audioTier === 'ai_synthesized'
                      ? 'AI-synthesized voice'
                      : 'Phonetic-first (approximate audio)'}
                  </td>
                  <td className="py-2.5 text-neutral-500 dark:text-neutral-400">{l.audioNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
