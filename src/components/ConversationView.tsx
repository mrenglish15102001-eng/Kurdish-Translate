import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Loader2, Mic, MicOff, Send, Trash2 } from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';
import { AudioButton } from './AudioButton';
import { getLanguage } from '../lib/languages';
import { transcribeAudio, translateText } from '../lib/api';
import { loadConversation, saveConversation } from '../lib/storage';
import type { ConversationMessage, LanguageCode } from '../types';

export function ConversationView() {
  const [langA, setLangA] = useState<LanguageCode>('en');
  const [langB, setLangB] = useState<LanguageCode>('ckb');
  const [messages, setMessages] = useState<ConversationMessage[]>(() => loadConversation());
  const [inputA, setInputA] = useState('');
  const [inputB, setInputB] = useState('');
  const [sending, setSending] = useState<'A' | 'B' | null>(null);
  const [recordingFor, setRecordingFor] = useState<'A' | 'B' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveConversation(messages);
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (speaker: 'A' | 'B', rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;
    const sourceLanguage = speaker === 'A' ? langA : langB;
    const targetLanguage = speaker === 'A' ? langB : langA;
    setSending(speaker);
    setError(null);
    try {
      const res = await translateText({
        text: clean,
        sourceLang: sourceLanguage,
        targetLang: targetLanguage,
        style: 'natural',
      });
      const msg: ConversationMessage = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        speaker,
        sourceLanguage,
        targetLanguage,
        originalText: clean,
        translatedText: res.translation,
        latinPronunciation: res.latinPronunciation,
        ipa: res.ipa,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, msg]);
      if (speaker === 'A') setInputA('');
      else setInputB('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversation translation failed.');
    } finally {
      setSending(null);
    }
  };

  const toggleRecord = async (speaker: 'A' | 'B') => {
    if (recordingFor === speaker) {
      recorderRef.current?.stop();
      setRecordingFor(null);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1];
          if (!base64) return;
          setSending(speaker);
          try {
            const tr = await transcribeAudio(
              base64,
              blob.type || 'audio/webm',
              speaker === 'A' ? langA : langB
            );
            if (tr.text) {
              await sendMessage(speaker, tr.text);
            } else {
              setSending(null);
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Voice transcription failed.');
            setSending(null);
          }
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = rec;
      rec.start();
      setRecordingFor(speaker);
    } catch {
      setError('Microphone permission is required for voice conversation.');
    }
  };

  const metaA = getLanguage(langA);
  const metaB = getLanguage(langB);

  return (
    <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 overflow-hidden flex flex-col min-h-[600px]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-neutral-100 dark:border-neutral-800">
        <LanguageSelector
          value={langA}
          onChange={(v) => v !== 'auto' && setLangA(v)}
          label="Speaker A language"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const prev = langA;
              setLangA(langB);
              setLangB(prev);
            }}
            aria-label="Swap conversation languages"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-[#009639] hover:text-[#009639] cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              title="Clear conversation"
              className="h-9 px-2.5 inline-flex items-center gap-1 rounded-lg text-xs text-neutral-500 hover:text-[#ED1C24] hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
        <LanguageSelector
          value={langB}
          onChange={(v) => v !== 'auto' && setLangB(v)}
          label="Speaker B language"
          align="right"
        />
      </div>

      {/* Transcript Feed */}
      <div className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto bg-neutral-50/50 dark:bg-[#0F141E] max-h-[440px]">
        {messages.length === 0 && (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
              Live two-way conversation mode
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
              Speak or type below in {metaA.name} or {metaB.name} to translate naturally back and forth with audio playback and Latin pronunciation.
            </p>
          </div>
        )}

        {messages.map((m) => {
          const isA = m.speaker === 'A';
          const srcMeta = getLanguage(m.sourceLanguage);
          const tgtMeta = getLanguage(m.targetLanguage);
          return (
            <div key={m.id} className={`flex ${isA ? 'justify-start' : 'justify-end'}`}>
              <div
                className={`max-w-[85%] sm:max-w-[70%] rounded-2xl p-4 space-y-2 border ${
                  isA
                    ? 'bg-white dark:bg-[#131823] border-neutral-200 dark:border-neutral-800'
                    : 'bg-[#009639]/8 dark:bg-[#009639]/15 border-[#009639]/25'
                }`}
              >
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {srcMeta.shortName} → {tgtMeta.shortName}
                </div>
                <div
                  dir={srcMeta.direction}
                  className={`text-sm text-neutral-600 dark:text-neutral-300 ${
                    srcMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                  }`}
                >
                  {m.originalText}
                </div>
                <div
                  dir={tgtMeta.direction}
                  className={`text-lg font-semibold text-neutral-900 dark:text-white ${
                    tgtMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                  }`}
                >
                  {m.translatedText}
                </div>
                {m.latinPronunciation && (
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">
                    {m.latinPronunciation}
                  </div>
                )}
                <div className="pt-1 flex justify-end">
                  <AudioButton text={m.translatedText} language={m.targetLanguage} size="sm" />
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="px-5 py-2 bg-[#ED1C24]/10 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
          {error}
        </div>
      )}

      {/* Dual Composer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 border-t border-neutral-100 dark:border-neutral-800 bg-white dark:bg-[#131823]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage('A', inputA);
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => toggleRecord('A')}
            aria-label={`Record ${metaA.name}`}
            className={`h-10 w-10 shrink-0 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer ${
              recordingFor === 'A'
                ? 'bg-[#ED1C24] text-white'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
            }`}
          >
            {recordingFor === 'A' ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <input
            type="text"
            dir={metaA.direction}
            value={inputA}
            onChange={(e) => setInputA(e.target.value)}
            placeholder={`Type in ${metaA.shortName}…`}
            className={`flex-1 h-10 px-3 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#009639]/30 ${
              metaA.direction === 'rtl' ? 'font-rtl-script' : ''
            }`}
          />
          <button
            type="submit"
            disabled={!inputA.trim() || sending !== null}
            aria-label="Send Speaker A"
            className="h-10 w-10 shrink-0 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 inline-flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            {sending === 'A' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage('B', inputB);
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => toggleRecord('B')}
            aria-label={`Record ${metaB.name}`}
            className={`h-10 w-10 shrink-0 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer ${
              recordingFor === 'B'
                ? 'bg-[#ED1C24] text-white'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
            }`}
          >
            {recordingFor === 'B' ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <input
            type="text"
            dir={metaB.direction}
            value={inputB}
            onChange={(e) => setInputB(e.target.value)}
            placeholder={`Type in ${metaB.shortName}…`}
            className={`flex-1 h-10 px-3 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#009639]/30 ${
              metaB.direction === 'rtl' ? 'font-rtl-script' : ''
            }`}
          />
          <button
            type="submit"
            disabled={!inputB.trim() || sending !== null}
            aria-label="Send Speaker B"
            className="h-10 w-10 shrink-0 rounded-xl bg-[#009639] text-white inline-flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            {sending === 'B' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}
