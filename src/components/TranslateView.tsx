import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Camera,
  Check,
  ClipboardPaste,
  Copy,
  FileText,
  Loader2,
  Mic,
  MicOff,
  Share2,
  Upload,
} from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';
import { AudioButton } from './AudioButton';
import { getLanguage } from '../lib/languages';
import { ocrTranslateImage, transcribeAudio, translateDocument, translateText } from '../lib/api';
import { getCachedTranslation, setCachedTranslation } from '../lib/storage';
import { findHawramiCorpusTranslation } from '../data/hawramiCorpus';
import type {
  AppSettings,
  LanguageCode,
  SourceLanguageCode,
  TranslationResult,
  TranslationStyle,
} from '../types';

interface TranslateViewProps {
  settings: AppSettings;
  onSaveTranslation: (result: TranslationResult) => void;
  isTranslationSaved: (sourceText: string, targetLang: LanguageCode) => boolean;
  onAddHistory: (result: TranslationResult) => void;
  onCompareDialects: (text: string) => void;
  prefill?: { text: string; sourceLang: SourceLanguageCode; targetLang: LanguageCode; nonce: number } | null;
}

type TranslateMode = 'text' | 'image' | 'document';

const TYPE_HERE_PLACEHOLDER: Record<LanguageCode, string> = {
  ckb: 'لێرە بنووسە',
  kmr: 'Li vir binivîse',
  hac: 'چێگە بنویسە',
  zza: 'Tîya binuse',
  sdh: 'لێرە بنویسە',
  lki: 'لێرە بنویس',
  lrc: 'اینچە بنویس',
  tly: 'ایو بنویس',
  bal: 'ادا نبیس',
  glk: 'ایئا بنویس',
  en: 'Type here',
  fa: 'اینجا بنویسید',
  ar: 'اكتب هنا',
  tr: 'Buraya yazın',
};

export function TranslateView({
  settings,
  onSaveTranslation,
  isTranslationSaved,
  onAddHistory,
  onCompareDialects,
  prefill,
}: TranslateViewProps) {
  const [mode, setMode] = useState<TranslateMode>('text');
  const [sourceLang, setSourceLang] = useState<SourceLanguageCode>(
    settings.defaultSourceLang === 'auto' ? 'ckb' : settings.defaultSourceLang
  );
  const [targetLang, setTargetLang] = useState<LanguageCode>(settings.defaultTargetLang);
  const [style, setStyle] = useState<TranslationStyle>(settings.defaultStyle);
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [streamingText, setStreamingText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sharedNote, setSharedNote] = useState<string | null>(null);
  const [audioNote, setAudioNote] = useState<string | null>(null);
  const [fullScreen, setFullScreen] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [dualScriptMode, setDualScriptMode] = useState<'native' | 'latin' | 'both'>('both');

  // Voice recording state
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const speechRecRef = useRef<{ stop: () => void } | null>(null);

  // Image OCR & Document state
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrPreview, setOcrPreview] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<{
    extractedText: string;
    detectedLanguage: LanguageCode;
    translation: string;
    latinPronunciation: string;
    ipa?: string;
    notes?: string;
  } | null>(null);
  const [docLoading, setDocLoading] = useState(false);
  const [docName, setDocName] = useState('');
  const [docResult, setDocResult] = useState<{
    detectedLanguage: LanguageCode;
    summary?: string;
    extractedText?: string;
    translation: string;
    latinPronunciation?: string;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const historyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (prefill) {
      setMode('text');
      setSourceLang(prefill.sourceLang === 'auto' ? 'ckb' : prefill.sourceLang);
      setTargetLang(prefill.targetLang);
      setInputText(prefill.text);
    }
  }, [prefill]);

  const executeTranslation = useCallback(
    async (text: string, sLang: SourceLanguageCode, tLang: LanguageCode, txStyle: TranslationStyle, withBreakdown: boolean) => {
      const clean = text.trim();
      if (!clean) {
        setResult(null);
        setStreamingText('');
        setError(null);
        return;
      }

      if (!withBreakdown) {
        if ((sLang === 'en' || sLang === 'auto') && tLang === 'hac') {
          const hit = findHawramiCorpusTranslation(clean, 'en-hac');
          if (hit) {
            abortRef.current?.abort();
            const refLabel = hit.ids.length === 1 ? `#${hit.ids[0]}` : `#${hit.ids.join(', #')}`;
            const verified: TranslationResult = {
              sourceText: clean,
              sourceLanguage: sLang,
              detectedLanguage: 'en',
              targetLanguage: 'hac',
              style: txStyle,
              translation: hit.translation,
              latinScript: hit.latin,
              latinPronunciation: hit.latin,
              isDirectPair: true,
              confidence: 'verified',
              notes: `Verified match from your Hawrami reference corpus (${refLabel} · ${hit.categories.join(', ')}).`,
              scriptLabel: getLanguage('hac').script,
              timestamp: Date.now(),
              cached: true,
            };
            setResult(verified);
            setStreamingText('');
            setError(null);
            setLoading(false);
            if (settings.autoSaveHistory) onAddHistory(verified);
            return;
          }
        }
        if ((sLang === 'hac' || sLang === 'auto') && tLang === 'en') {
          const hit = findHawramiCorpusTranslation(clean, 'hac-en');
          if (hit) {
            abortRef.current?.abort();
            const refLabel = hit.ids.length === 1 ? `#${hit.ids[0]}` : `#${hit.ids.join(', #')}`;
            const verified: TranslationResult = {
              sourceText: clean,
              sourceLanguage: sLang,
              detectedLanguage: 'hac',
              targetLanguage: 'en',
              style: txStyle,
              translation: hit.translation,
              latinPronunciation: hit.latin,
              isDirectPair: true,
              confidence: 'verified',
              notes: `Verified match from your Hawrami reference corpus (${refLabel} · ${hit.categories.join(', ')}).`,
              scriptLabel: getLanguage('en').script,
              timestamp: Date.now(),
              cached: true,
            };
            setResult(verified);
            setStreamingText('');
            setError(null);
            setLoading(false);
            if (settings.autoSaveHistory) onAddHistory(verified);
            return;
          }
        }
      }

      const cacheKey = `${sLang}|${tLang}|${txStyle}|${withBreakdown ? '1' : '0'}|${clean}`;
      const cached = getCachedTranslation(cacheKey);
      if (cached) {
        abortRef.current?.abort();
        setResult({ ...cached, cached: true });
        setStreamingText('');
        setError(null);
        setLoading(false);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      setAudioNote(null);

      try {
        const data = await translateText(
          { text: clean, sourceLang: sLang, targetLang: tLang, style: txStyle, includeBreakdown: withBreakdown },
          controller.signal
        );
        if (controller.signal.aborted) return;
        setStreamingText('');
        setResult(data);
        setCachedTranslation(cacheKey, data);

        if (settings.autoSaveHistory) {
          if (historyTimerRef.current) window.clearTimeout(historyTimerRef.current);
          historyTimerRef.current = window.setTimeout(() => {
            onAddHistory(data);
          }, 1200);
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setStreamingText('');
        setResult(null);
        setError(err instanceof Error ? err.message : 'Translation failed. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [onAddHistory, settings.autoSaveHistory]
  );

  // Instant debounced translation as user types
  useEffect(() => {
    if (!settings.autoTranslate || mode !== 'text') return;
    if (!inputText.trim()) {
      abortRef.current?.abort();
      setResult(null);
      setStreamingText('');
      setError(null);
      setLoading(false);
      return;
    }
    const timer = window.setTimeout(() => {
      executeTranslation(inputText, sourceLang, targetLang, style, showBreakdown);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [inputText, sourceLang, targetLang, style, showBreakdown, settings.autoTranslate, mode, executeTranslation]);

  const handleSwap = () => {
    if (sourceLang === 'auto') {
      const detected = result?.detectedLanguage || 'en';
      setSourceLang(targetLang);
      setTargetLang(detected);
    } else {
      const prevSource = sourceLang;
      setSourceLang(targetLang);
      setTargetLang(prevSource);
    }
    if (result?.translation) {
      setInputText(result.translation);
    }
  };

  const handleCopy = async () => {
    const textToCopy = result?.translation || streamingText;
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setSharedNote('Could not access clipboard.');
    }
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setInputText(clip.slice(0, 8000));
    } catch {
      setError('Clipboard read permission was denied by your browser.');
    }
  };

  const handleShare = async () => {
    if (!result) return;
    const shareText = `${result.sourceText}\n→ ${result.translation}${
      result.latinPronunciation ? `\n(${result.latinPronunciation})` : ''
    }\n— Translated with Kurdify`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Kurdify Translation', text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        setSharedNote('Translation copied for sharing');
        setTimeout(() => setSharedNote(null), 2200);
      }
    } catch {
      // User canceled share
    }
  };

  const toggleVoiceInput = async () => {
    if (listening) {
      speechRecRef.current?.stop();
      mediaRecorderRef.current?.stop();
      setListening(false);
      return;
    }

    setError(null);
    // Use MediaRecorder + Gemini Transcribe for reliable Kurdish/multilingual speech capture
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          setTranscribing(true);
          try {
            const reader = new FileReader();
            reader.onloadend = async () => {
              const base64 = String(reader.result || '').split(',')[1];
              if (!base64) {
                setTranscribing(false);
                return;
              }
              try {
                const res = await transcribeAudio(base64, blob.type || 'audio/webm', sourceLang);
                if (res.text) {
                  setInputText((prev) => (prev ? `${prev} ${res.text}` : res.text));
                }
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Voice transcription failed.');
              } finally {
                setTranscribing(false);
              }
            };
            reader.readAsDataURL(blob);
          } catch {
            setTranscribing(false);
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setListening(true);
        return;
      } catch {
        // Fall through to Web Speech API
      }
    }

    // Fallback: Web Speech API
    const SpeechRec = (window as unknown as { SpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void }; webkitSpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void } }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setError('Voice input is not supported in this browser.');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = sourceLang === 'auto' ? 'en-US' : getLanguage(sourceLang).browserVoiceLang;
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || '';
      if (transcript) setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      setError('Could not capture voice audio.');
    };
    speechRecRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleImageUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (PNG, JPG, WebP).');
      return;
    }
    setError(null);
    setOcrResult(null);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = String(reader.result || '');
      setOcrPreview(dataUrl);
      const base64 = dataUrl.split(',')[1];
      if (!base64) return;
      setOcrLoading(true);
      try {
        const res = await ocrTranslateImage(base64, file.type, targetLang);
        setOcrResult(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Image translation failed.');
      } finally {
        setOcrLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDocumentUpload = (file: File) => {
    setError(null);
    setDocResult(null);
    setDocName(file.name);
    setDocLoading(true);

    if (file.type === 'application/pdf') {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = String(reader.result || '').split(',')[1];
        try {
          const res = await translateDocument({
            fileBase64: base64,
            mimeType: 'application/pdf',
            fileName: file.name,
            targetLang,
            style,
          });
          setDocResult(res);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'PDF translation failed.');
        } finally {
          setDocLoading(false);
        }
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const text = String(reader.result || '');
        try {
          const res = await translateDocument({
            textContent: text,
            fileName: file.name,
            targetLang,
            style,
          });
          setDocResult(res);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Document translation failed.');
        } finally {
          setDocLoading(false);
        }
      };
      reader.readAsText(file);
    }
  };

  const sourceMeta = sourceLang === 'auto'
    ? (result?.detectedLanguage ? getLanguage(result.detectedLanguage) : null)
    : getLanguage(sourceLang);
  const targetMeta = getLanguage(targetLang);
  const saved = result ? isTranslationSaved(result.sourceText, result.targetLanguage) : false;
  const outputFontClass = settings.fontScale === 'large' ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl';
  const inputFontClass = settings.fontScale === 'large' ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl';

  return (
    <div className={fullScreen ? 'fixed inset-0 z-50 bg-[#F8F9FB] dark:bg-[#0B0E14] p-4 sm:p-6 overflow-y-auto' : 'space-y-6'}>
      {/* Mode & Style Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-[#131823] border border-neutral-200/80 dark:border-neutral-800">
          <button
            type="button"
            onClick={() => setMode('text')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'text'
                ? 'bg-white dark:bg-[#1F2736] text-neutral-900 dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Text
          </button>
          <button
            type="button"
            onClick={() => setMode('image')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'image'
                ? 'bg-white dark:bg-[#1F2736] text-neutral-900 dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Image OCR
          </button>
          <button
            type="button"
            onClick={() => setMode('document')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'document'
                ? 'bg-white dark:bg-[#1F2736] text-neutral-900 dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Document / PDF
          </button>
        </div>
      </div>

      {/* Main Translation Card */}
      {mode === 'text' && (
        <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 overflow-hidden shadow-sm">
          {/* Subtle Kurdish Flag 3-segment top hairline accent */}
          <div className="h-[3px] w-full flex">
            <div className="flex-1 bg-[#ED1C24]" />
            <div className="flex-[0.6] bg-[#F7C843]" />
            <div className="flex-1 bg-[#009639]" />
          </div>

          {/* Language Selector Header */}
          <div className="flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-b border-neutral-100 dark:border-neutral-800">
            <div className="flex items-center gap-2 min-w-0">
              <LanguageSelector
                value={sourceLang === 'auto' ? 'ckb' : sourceLang}
                onChange={(val) => setSourceLang(val)}
                label="Source language"
              />
            </div>

            <button
              type="button"
              onClick={handleSwap}
              title="Swap languages"
              aria-label="Swap source and target languages"
              className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-[#009639] hover:text-[#009639] dark:hover:text-[#4ADE80] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-end min-w-0">
              <LanguageSelector
                value={targetLang}
                onChange={(val) => {
                  if (val !== 'auto') setTargetLang(val);
                }}
                label="Target language"
                align="right"
              />
            </div>
          </div>

          {/* Dual Panes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-neutral-100 dark:divide-neutral-800">
            {/* Source Input Pane */}
            <div className={`flex flex-col justify-between p-4 sm:p-6 ${fullScreen ? 'min-h-[380px]' : 'min-h-[250px]'}`}>
              <div className="relative flex-1 flex flex-col">
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value.slice(0, 8000))}
                  dir={sourceMeta?.direction || 'auto'}
                  placeholder={TYPE_HERE_PLACEHOLDER[sourceLang === 'auto' ? 'ckb' : sourceLang] || 'Type here'}
                  aria-label="Source text to translate"
                  className={`w-full flex-1 resize-none bg-transparent text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none leading-relaxed ${inputFontClass} ${
                    sourceMeta?.direction === 'rtl' ? 'font-rtl-script' : ''
                  }`}
                />
              </div>

              <div className="pt-4 mt-2 flex items-center justify-between gap-2 border-t border-neutral-100/80 dark:border-neutral-800/70">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    title={listening ? 'Stop recording' : 'Voice input'}
                    aria-label={listening ? 'Stop voice recording' : 'Start voice input'}
                    className={`h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      listening
                        ? 'bg-[#ED1C24]/10 text-[#ED1C24]'
                        : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {transcribing ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#009639]" />
                    ) : listening ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                    <span className="hidden sm:inline">
                      {transcribing ? 'Transcribing…' : listening ? 'Stop' : 'Speak'}
                    </span>
                  </button>

                  {inputText && (
                    <AudioButton
                      text={inputText}
                      language={result?.detectedLanguage || (sourceLang === 'auto' ? 'en' : sourceLang)}
                      speed={settings.speechSpeed}
                      onStatusNote={setAudioNote}
                    />
                  )}

                  {!inputText && (
                    <button
                      type="button"
                      onClick={handlePaste}
                      className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" />
                      Paste
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {!settings.autoTranslate && (
                    <button
                      type="button"
                      onClick={() => executeTranslation(inputText, sourceLang, targetLang, style, showBreakdown)}
                      disabled={!inputText.trim() || loading}
                      className="h-8 px-3 rounded-lg bg-[#009639] text-white text-xs font-semibold hover:bg-[#007d30] disabled:opacity-40 cursor-pointer"
                    >
                      Translate
                    </button>
                  )}
                  <span className="text-xs text-neutral-400 tabular-nums">
                    {inputText.length.toLocaleString()} / 8,000
                  </span>
                </div>
              </div>
            </div>

            {/* Target Output Pane */}
            <div className={`flex flex-col justify-between p-4 sm:p-6 bg-neutral-50/70 dark:bg-[#0F141E] ${fullScreen ? 'min-h-[380px]' : 'min-h-[250px]'}`}>
              <div className="flex-1 space-y-3">
                {/* Dual-script switch for Hawrami / Kalhuri */}
                {targetMeta.supportsDualScript && settings.showDualScript && result?.latinScript && (
                  <div className="flex items-center justify-end gap-1">
                    {(['native', 'latin', 'both'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDualScriptMode(m)}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                          dualScriptMode === m
                            ? 'bg-white dark:bg-[#1C2434] text-neutral-900 dark:text-white shadow-sm'
                            : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                        }`}
                      >
                        {m === 'native' ? 'Arabic script' : m === 'latin' ? 'Latin' : 'Both'}
                      </button>
                    ))}
                  </div>
                )}

                {loading && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#009639] dark:text-[#4ADE80]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Translating…</span>
                  </div>
                )}

                {loading && !streamingText && !result && (
                  <div className="space-y-3 py-2">
                    <div className="h-6 w-3/4 rounded-md bg-neutral-200/70 dark:bg-neutral-800 animate-pulse" />
                    <div className="h-4 w-1/2 rounded-md bg-neutral-200/50 dark:bg-neutral-800/70 animate-pulse" />
                  </div>
                )}

                {error && (
                  <div className="p-3 rounded-xl bg-[#ED1C24]/10 border border-[#ED1C24]/25 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
                    {error}
                  </div>
                )}

                {!loading && !error && !result && !streamingText && (
                  <p className="text-neutral-400 dark:text-neutral-500 text-lg">
                    Translation appears automatically as you type…
                  </p>
                )}

                {/* Live streamed translation text while completing metadata */}
                {streamingText && (
                  <div
                    dir={targetMeta.direction}
                    className={`text-neutral-900 dark:text-white leading-relaxed whitespace-pre-wrap ${outputFontClass} ${
                      targetMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                    }`}
                  >
                    {streamingText}
                  </div>
                )}

                {/* Completed translation */}
                {!streamingText && result && (
                  <div className={`space-y-3 animate-fade-up transition-opacity duration-150 ${loading ? 'opacity-50' : 'opacity-100'}`}>
                    {(!targetMeta.supportsDualScript || dualScriptMode !== 'latin') && (
                      <div
                        dir={targetMeta.direction}
                        className={`text-neutral-900 dark:text-white font-medium leading-relaxed whitespace-pre-wrap select-text ${outputFontClass} ${
                          targetMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                        }`}
                      >
                        {result.translation}
                      </div>
                    )}

                    {targetMeta.supportsDualScript &&
                      result.latinScript &&
                      dualScriptMode !== 'native' && (
                        <div className="text-base font-medium text-neutral-700 dark:text-neutral-200 pt-1">
                          {result.latinScript}
                        </div>
                      )}

                    {/* Pronunciation & IPA */}
                    {(settings.showLatinPronunciation && result.latinPronunciation) ||
                    (settings.showIpa && result.ipa) ? (
                      <div className="pt-2 space-y-1">
                        {settings.showLatinPronunciation && result.latinPronunciation && (
                          <div className="text-sm text-neutral-600 dark:text-neutral-300">
                            <span className="text-xs text-neutral-400 mr-2">Latin pronunciation</span>
                            <span className="font-medium text-neutral-800 dark:text-neutral-100">
                              {result.latinPronunciation}
                            </span>
                          </div>
                        )}
                        {settings.showIpa && result.ipa && (
                          <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono-phonetic">
                            <span className="font-sans text-neutral-400 mr-2">IPA</span>
                            {result.ipa}
                          </div>
                        )}
                      </div>
                    ) : null}

                    {audioNote && (
                      <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40 rounded-lg px-3 py-2">
                        {audioNote}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action Bar */}
              <div className="pt-4 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/70 dark:border-neutral-800">
                <div className="flex items-center gap-1">
                  {result && (
                    <AudioButton
                      text={result.translation}
                      language={result.targetLanguage}
                      latinFallback={result.latinPronunciation}
                      speed={settings.speechSpeed}
                      showSlow
                      onStatusNote={setAudioNote}
                    />
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopy}
                    disabled={!result && !streamingText}
                    title="Copy translation"
                    aria-label="Copy translation"
                    className="h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#009639]" /> : <Copy className="w-4 h-4" />}
                    <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => result && onSaveTranslation(result)}
                    disabled={!result}
                    title={saved ? 'Saved' : 'Save translation'}
                    aria-label="Save translation"
                    className={`h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer ${
                      saved
                        ? 'text-[#B45309] dark:text-[#F7C843] bg-[#F7C843]/15'
                        : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                    <span className="hidden sm:inline">{saved ? 'Saved' : 'Save'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    disabled={!result}
                    title="Share translation"
                    aria-label="Share translation"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {sharedNote && (
                <div className="text-right text-[11px] text-[#009639] mt-1">{sharedNote}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Contextual Insights below result */}
      {mode === 'text' && result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-fade-up">
          {/* Alternatives & Notes */}
          <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                Linguistic notes &amp; alternatives
              </h3>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setShowBreakdown((v) => !v)}
                  className="text-[#009639] dark:text-[#4ADE80] hover:underline font-medium cursor-pointer"
                >
                  {showBreakdown ? 'Hide word breakdown' : 'Word-by-word pronunciation'}
                </button>
                <button
                  type="button"
                  onClick={() => onCompareDialects(result.sourceText)}
                  className="text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:underline font-medium cursor-pointer"
                >
                  Compare all 7 Kurdish varieties
                </button>
              </div>
            </div>

            {result.notes && (
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {result.notes}
              </p>
            )}

            {result.fallbackNote && (
              <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                Note: {result.fallbackNote}
              </p>
            )}

            {result.alternatives && result.alternatives.length > 0 && (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 border-t border-neutral-100 dark:border-neutral-800 pt-2">
                {result.alternatives.map((alt, idx) => (
                  <div key={idx} className="py-2.5 flex flex-wrap items-baseline justify-between gap-2">
                    <div className="space-y-0.5">
                      <div
                        dir={targetMeta.direction}
                        className={`text-sm font-medium text-neutral-900 dark:text-neutral-100 ${
                          targetMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                        }`}
                      >
                        {alt.text}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {alt.latinPronunciation}
                        {alt.register ? ` · ${alt.register}` : ''}
                        {alt.note ? ` · ${alt.note}` : ''}
                      </div>
                    </div>
                    <AudioButton text={alt.text} language={result.targetLanguage} size="sm" />
                  </div>
                ))}
              </div>
            )}

            {showBreakdown && result.wordByWord && result.wordByWord.length > 0 && (
              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800">
                <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2">
                  Word-by-word breakdown
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {result.wordByWord.map((w, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between gap-2 py-2 border-b border-neutral-100 dark:border-neutral-800/70"
                    >
                      <div className="min-w-0">
                        <div
                          dir={targetMeta.direction}
                          className={`text-base font-medium text-neutral-900 dark:text-white ${
                            targetMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                          }`}
                        >
                          {w.word}
                        </div>
                        <div className="text-xs text-neutral-600 dark:text-neutral-300">
                          {w.latin} · <span className="font-mono-phonetic">{w.ipa}</span>
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                          {w.meaning}
                          {w.tip ? ` — ${w.tip}` : ''}
                        </div>
                      </div>
                      <AudioButton text={w.word} language={result.targetLanguage} size="sm" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Audio Honesty Card */}
          <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
              Pronunciation &amp; voice note
            </h3>
            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {targetMeta.audioNote}
            </p>
            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400 space-y-1">
              <div>
                <span className="font-medium text-neutral-700 dark:text-neutral-200">Target script:</span>{' '}
                {targetMeta.script}
              </div>
              <div>
                <span className="font-medium text-neutral-700 dark:text-neutral-200">Direction:</span>{' '}
                {targetMeta.direction === 'rtl' ? 'Right-to-Left (RTL)' : 'Left-to-Right (LTR)'}
              </div>
              <div>
                <span className="font-medium text-neutral-700 dark:text-neutral-200">Regions:</span>{' '}
                {targetMeta.regions}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IMAGE OCR MODE */}
      {mode === 'image' && (
        <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
                Image &amp; Camera OCR Translation
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Upload a photo of signage, books, or handwritten notes in any supported script.
              </p>
            </div>
            <LanguageSelector
              value={targetLang}
              onChange={(val) => {
                if (val !== 'auto') setTargetLang(val);
              }}
              label="Target language for OCR"
              align="right"
            />
          </div>

          <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#0F141E] py-10 px-4 cursor-pointer hover:border-[#009639] transition-colors">
            <Upload className="w-6 h-6 text-[#009639]" />
            <span className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
              Choose an image or capture with camera
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              PNG, JPG, WebP supported
            </span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageUpload(file);
              }}
            />
          </label>

          {error && (
            <div className="p-3 rounded-xl bg-[#ED1C24]/10 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          {ocrLoading && (
            <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
              <Loader2 className="w-4 h-4 animate-spin text-[#009639]" />
              Extracting text and translating…
            </div>
          )}

          {ocrPreview && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <div className="space-y-2">
                <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Source image</div>
                <img
                  src={ocrPreview}
                  alt="Uploaded text for OCR translation"
                  className="w-full max-h-[300px] object-contain rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900"
                />
              </div>
              {ocrResult && (
                <div className="space-y-4">
                  <div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                      Extracted text · {getLanguage(ocrResult.detectedLanguage).name}
                    </div>
                    <p
                      dir={getLanguage(ocrResult.detectedLanguage).direction}
                      className="text-sm text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap"
                    >
                      {ocrResult.extractedText}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800">
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                      Translation · {getLanguage(targetLang).name}
                    </div>
                    <p
                      dir={getLanguage(targetLang).direction}
                      className="text-base font-medium text-neutral-900 dark:text-white whitespace-pre-wrap font-rtl-script"
                    >
                      {ocrResult.translation}
                    </p>
                    {ocrResult.latinPronunciation && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                        {ocrResult.latinPronunciation}
                      </p>
                    )}
                    <div className="mt-3">
                      <AudioButton text={ocrResult.translation} language={targetLang} showSlow />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* DOCUMENT / PDF MODE */}
      {mode === 'document' && (
        <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
                Document &amp; PDF Translation
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Upload PDF, TXT, or Markdown files to preserve headings and paragraph flow.
              </p>
            </div>
            <LanguageSelector
              value={targetLang}
              onChange={(val) => {
                if (val !== 'auto') setTargetLang(val);
              }}
              label="Target language for document"
              align="right"
            />
          </div>

          <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#0F141E] py-10 px-4 cursor-pointer hover:border-[#009639] transition-colors">
            <FileText className="w-6 h-6 text-[#009639]" />
            <span className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
              Select a PDF, TXT, or MD file
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              Translated directly into {getLanguage(targetLang).name}
            </span>
            <input
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleDocumentUpload(file);
              }}
            />
          </label>

          {error && (
            <div className="p-3 rounded-xl bg-[#ED1C24]/10 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          {docLoading && (
            <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
              <Loader2 className="w-4 h-4 animate-spin text-[#009639]" />
              Reading and translating {docName}…
            </div>
          )}

          {docResult && (
            <div className="space-y-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 animate-fade-up">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {docName} · Detected {getLanguage(docResult.detectedLanguage).name} →{' '}
                  {getLanguage(targetLang).name}
                </div>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(docResult.translation)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#009639] hover:underline cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy translation
                </button>
              </div>
              {docResult.summary && (
                <p className="text-xs text-neutral-600 dark:text-neutral-300 italic">{docResult.summary}</p>
              )}
              <div
                dir={getLanguage(targetLang).direction}
                className={`p-4 rounded-xl bg-neutral-50 dark:bg-[#0F141E] text-sm leading-relaxed text-neutral-900 dark:text-neutral-100 whitespace-pre-wrap max-h-[420px] overflow-y-auto ${
                  getLanguage(targetLang).direction === 'rtl' ? 'font-rtl-script' : ''
                }`}
              >
                {docResult.translation}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
