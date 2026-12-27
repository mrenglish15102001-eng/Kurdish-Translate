import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Loader2, Mic, MicOff, RotateCcw, Send } from 'lucide-react';
import { AudioButton } from './AudioButton';
import { KURDISH_LANGUAGES, REGIONAL_LANGUAGES, getLanguage } from '../lib/languages';
import { sendPracticeChat, transcribeAudio } from '../lib/api';
import type { CEFRLevel, LanguageCode, PracticeChatMessage } from '../types';

const CEFR_LEVELS: { id: CEFRLevel; label: string; desc: string }[] = [
  { id: 'A1', label: 'A1', desc: 'Beginner' },
  { id: 'A2', label: 'A2', desc: 'Elementary' },
  { id: 'B1', label: 'B1', desc: 'Intermediate' },
  { id: 'B2', label: 'B2', desc: 'Upper-Int.' },
  { id: 'C1', label: 'C1', desc: 'Advanced' },
  { id: 'C2', label: 'C2', desc: 'Mastery' },
];

const TOPICS = [
  'Everyday conversation',
  'Self-introduction',
  'Greetings & family',
  'Food & café',
  'Travel & directions',
  'Work & studies',
  'Culture & traditions',
];

const DIALECT_PERSONAS: Record<string, { name: string; initial: string; city: string; greeting: string; latin: string; english: string; suggestions: { text: string; latin: string; meaning: string }[] }> = {
  ckb: {
    name: 'Rebaz',
    initial: 'R',
    city: 'Slemani',
    greeting: 'سڵاو هاوڕێ! من ڕێبازم، تازە چام خواردەوە. ئەمڕۆ چۆنیت و خەریکی چیت؟',
    latin: 'Silaw hawřê! Min Řêbazim, taze çam xwardewe. Emřo çonît û xerîkî çît?',
    english: 'Hey friend! I’m Rebaz — just finished a cup of tea. How are you doing today and what are you up to?',
    suggestions: [
      { text: 'باشم سوپاس! تۆ چۆنیت؟', latin: 'Başîm supas! To çonît?', meaning: 'I’m good, thanks! How are you?' },
      { text: 'منیش زۆر حەزم لە چایە!', latin: 'Minîş zor hezim le çaye!', meaning: 'I love tea too!' },
      { text: 'ئەمڕۆ کەمێک ماندووم.', latin: 'Emřo kemêk mandûm.', meaning: 'I’m a bit tired today.' },
    ],
  },
  kmr: {
    name: 'Dilan',
    initial: 'D',
    city: 'Amed',
    greeting: 'Silav hevalê min! Ez Dîlan im. Îro hewa li vir pir xweş e — tu çawa yî, çi dikî?',
    latin: 'Silav hevalê min! Ez Dîlan im. Îro hewa li vir pir xweş e — tu çawa yî, çi dikî?',
    english: 'Hi my friend! I’m Dilan. The weather here is really lovely today — how are you, what are you up to?',
    suggestions: [
      { text: 'Baş im heval, spas! Tu çawa yî?', latin: 'Baş im heval, spas! Tu çawa yî?', meaning: 'I’m good friend, thanks! How are you?' },
      { text: 'Hewa li vir jî xweş e.', latin: 'Hewa li vir jî xweş e.', meaning: 'The weather is nice here too.' },
      { text: 'Îro hinekî karê min heye.', latin: 'Îro hinekî karê min heye.', meaning: 'I have a bit of work today.' },
    ],
  },
  hac: {
    name: 'Saman',
    initial: 'S',
    city: 'Hawraman',
    greeting: 'سڵام هامڕێ! من سامانەنا، جە هەورامانۆ. فرە وەشحاڵەنا قسێ چنێت کەروو — ئارۆ چەنینی؟',
    latin: 'Silam hamřê! Min Samanena, ce Hewramano. Fire weşhałena qisê çinêt kerû — aro çenînî?',
    english: 'Hello friend! I’m Saman, from Hawraman. So happy to chat with you — how are you today?',
    suggestions: [
      { text: 'خاسەنا، سپاست کەروو! تۆ چەنینی؟', latin: 'Xasena, sipasit kerû! To çenînî?', meaning: 'I’m fine, thank you! How are you?' },
      { text: 'هەورامان فرە وەشەن!', latin: 'Hewraman fire weşen!', meaning: 'Hawraman is so lovely!' },
      { text: 'نامێ من ئەحمەدا.', latin: 'Namê min Ehmeda.', meaning: 'My name is Ahmad.' },
    ],
  },
  zza: {
    name: 'Rojin',
    initial: 'R',
    city: 'Dersim',
    greeting: 'Selam embazê mi! Ez Rojîn a, Dêrsim ra. Ewro ti senên î, keyeyê şima çitur o?',
    latin: 'Selam embazê mi! Ez Rojîn a, Dêrsim ra. Ewro ti senên î, keyeyê şima çitur o?',
    english: 'Hi my friend! I’m Rojin, from Dersim. How are you today, how is everyone at home?',
    suggestions: [
      { text: 'Ez baş a, weş be! Ti senên a?', latin: 'Ez baş a, weş be! Ti senên a?', meaning: 'I’m good, thank you! How are you?' },
      { text: 'Keyeyê ma zaf baş o.', latin: 'Keyeyê ma zaf baş o.', meaning: 'Everyone at home is doing great.' },
      { text: 'Nameyê mi Azad o.', latin: 'Nameyê mi Azad o.', meaning: 'My name is Azad.' },
    ],
  },
  sdh: {
    name: 'Kardo',
    initial: 'K',
    city: 'Kirmaşan, Eastern Kurdistan',
    greeting: 'سڵام ڕەفیق! من کاردۆم، لە کرماشانەوە، کوردستانی ڕۆژهەڵات. خوەشحاڵم هاتی — ئمڕوو حاڵت چوونە، خوەشی؟',
    latin: 'Silam řefîq! Min Kardom, le Kirmaşanewe, Kurdistanî Řojhełat. Xweşhałim hatî — imřû hałit çûne, xweşî?',
    english: 'Hey friend! I’m Kardo, from Kirmaşan in Eastern Kurdistan. Glad you’re here — how are you today, all good?',
    suggestions: [
      { text: 'خوەم سپاس! تۆ چوونی؟', latin: 'Xwem sipas! To çûnî?', meaning: 'I’m great thanks! How are you?' },
      { text: 'خوەشحاڵم وە ناسینت.', latin: 'Xweşhałim we nasînit.', meaning: 'Nice to meet you!' },
      { text: 'کرماشان فرە خوەشە!', latin: 'Kirmaşan fire xweşe!', meaning: 'Kirmaşan is so lovely!' },
    ],
  },
  lki: {
    name: 'Payam',
    initial: 'P',
    city: 'Kirmaşan / Loristan, Eastern Kurdistan',
    greeting: 'سڵام ڕەفیق! من پەیامم، جە لەکستان و کوردستانی ڕۆژهەڵات. فرە خوەشحاڵم چەنید قسێ کەرم — ئمڕوو چوونی؟',
    latin: 'Silam řefîq! Min Peyamim, ce Lekistan û Kurdistanî Řojhełat. Fire xweşhałim çenîd qisê kerim — imřû çûnî?',
    english: 'Hey friend! I’m Payam, from Lakistan in Eastern Kurdistan. So happy to chat with you — how are you today?',
    suggestions: [
      { text: 'خاسم سپاس! تو چوونی؟', latin: 'Xasim sipas! To çûnî?', meaning: 'I’m good, thanks! How are you?' },
      { text: 'خوەشحاڵ بووم وە ناسیند.', latin: 'Xweşhał bûm we nasînid.', meaning: 'Nice to meet you!' },
      { text: 'ئمڕوو هەوا فرە خوەشە.', latin: 'Imřû hewa fire xweşe.', meaning: 'The weather is really nice today.' },
    ],
  },
  lrc: {
    name: 'Sherzad',
    initial: 'Ş',
    city: 'Loristan, Eastern Kurdistan',
    greeting: 'سڵام ڕەفیق! مو شێرزادم، جە لوڕستان، کوردستانی ڕۆژهەڵات. فرە خۆشحاڵم گەپ مەزنیم — ئمڕوو چەتۆری؟',
    latin: 'Silam řefîq! Mo Şêrzadim, ce Lořistan, Kurdistanî Řojhełat. Fire xoşhałim gep mezenîm — imřû çetorî?',
    english: 'Hey friend! I’m Sherzad, from Loristan in Eastern Kurdistan. So happy we’re chatting — how are you today?',
    suggestions: [
      { text: 'خوم سپاس! تو چەتۆری؟', latin: 'Xom sipas! To çetorî?', meaning: 'I’m good thanks! How are you?' },
      { text: 'من لە کوردستان دەژیم.', latin: 'Min le Kurdistan dejîm.', meaning: 'I live in Kurdistan.' },
      { text: 'کوێستانەکانی لوڕستان فرە خوەشن.', latin: 'Kwêstanekanî Lořistan fire xweşin.', meaning: 'The mountains of Loristan are so beautiful.' },
    ],
  },
  tly: {
    name: 'Anar',
    initial: 'A',
    city: 'Talysh coast',
    greeting: 'سلام همباز! من أنارم، تالشی جه. چوکم خوشحالم کی دت گپ جنم — امرژ چوکونی؟',
    latin: 'Salom hamboz! Min Anarim, Tolışî ce. Çokim xoşholim ki dıt gap cenım — ımruj çokonî?',
    english: 'Hello friend! I’m Anar, from the Talysh coast. So happy to chat with you — how are you today?',
    suggestions: [
      { text: 'چوکم، تشکر! تو چوکونی؟', latin: 'Çokim, taşakkur! Tı çokonî?', meaning: 'I’m good, thanks! How are you?' },
      { text: 'تالشی زوان چوکه.', latin: 'Tolışî zıvon çoke.', meaning: 'The Talysh language is lovely.' },
      { text: 'من امرژ چای پێەمە.', latin: 'Min ımruj çoy piyeme.', meaning: 'I’m drinking tea today.' },
    ],
  },
  bal: {
    name: 'Zareen',
    initial: 'Z',
    city: 'Balochistan',
    greeting: 'سلام سنگت! من زرین آں، چہ بلوچستانءَ. باز وش ات کہ تئی گورا گپ جنان — مرچی چون ئے؟',
    latin: 'Salām sangat! Man Zareen ān, che Balōchistān-ā. Bāz wash at ki taī gōrā gap janān — marčī chōn ē?',
    english: 'Hello friend! I’m Zareen, from Balochistan. So glad to chat with you — how are you today?',
    suggestions: [
      { text: 'وش آں، منتوار! تو چون ئے؟', latin: 'Wash ān, minnatwār! Taw chōn ē?', meaning: 'I’m well, thank you! How are you?' },
      { text: 'بلوچی زبان باز شر اِنت.', latin: 'Balōchī zabān bāz sharr int.', meaning: 'Balochi is a very beautiful language.' },
      { text: 'مرچی موسم باز وش اِنت.', latin: 'Marčī mōsam bāz wash int.', meaning: 'The weather is very nice today.' },
    ],
  },
  glk: {
    name: 'Kaveh',
    initial: 'K',
    city: 'Rasht, Gilan',
    greeting: 'سلام رفیق! مو کاوه‌ام، گیلان جی. خیلی خوشحالم تی همرا گب زئنم — امروز تی حال چطوره؟',
    latin: 'Salâm rafîq! Mo Kâve-am, Gîlân jî. Xeylî xoşhâlem tî hamrâ gab zenem — emrûz tî hâl chetore?',
    english: 'Hello friend! I’m Kaveh, from Rasht in Gilan. So happy to chat with you — how are you today?',
    suggestions: [
      { text: 'خوبم، ممنون! تو چطوری؟', latin: 'Xûbem, mamnûn! To chetorî?', meaning: 'I’m good, thanks! How are you?' },
      { text: 'گیلان هوا امروز خیلی خوبه.', latin: 'Gîlân havâ emrûz xeylî xûbe.', meaning: 'The weather in Gilan is great today.' },
      { text: 'مو چای خیلی دوست دأرم.', latin: 'Mo çây xeylî dûst dârem.', meaning: 'I really love tea.' },
    ],
  },
};

const STORAGE_KEY = 'kurdify_practice_chat_v1';

function buildWelcomeMessage(dialect: LanguageCode): PracticeChatMessage {
  const p = DIALECT_PERSONAS[dialect] || DIALECT_PERSONAS.ckb;
  return {
    id: `welcome-${dialect}-${Date.now()}`,
    role: 'assistant',
    text: p.greeting,
    latin: p.latin,
    englishTranslation: p.english,
    suggestedReplies: p.suggestions,
    timestamp: Date.now(),
  };
}

function loadChatSessions(): Record<string, PracticeChatMessage[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveChatSessions(sessions: Record<string, PracticeChatMessage[]>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota issues
  }
}

export function DialectChatView() {
  const [dialect, setDialect] = useState<LanguageCode>('ckb');
  const [cefrLevel, setCefrLevel] = useState<CEFRLevel>('A1');
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [showEnglish, setShowEnglish] = useState(true);
  const [sessions, setSessions] = useState<Record<string, PracticeChatMessage[]>>(() => loadChatSessions());
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const sessionKey = `${dialect}:${cefrLevel}`;
  const messages = sessions[sessionKey] && sessions[sessionKey].length > 0
    ? sessions[sessionKey]
    : [buildWelcomeMessage(dialect)];

  const dialectMeta = getLanguage(dialect);
  const persona = DIALECT_PERSONAS[dialect] || DIALECT_PERSONAS.ckb;
  const activeLevelMeta = CEFR_LEVELS.find((l) => l.id === cefrLevel) || CEFR_LEVELS[0];
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, loading]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const persistSession = (key: string, nextMessages: PracticeChatMessage[]) => {
    setSessions((prev) => {
      const updated = { ...prev, [key]: nextMessages.slice(-40) };
      saveChatSessions(updated);
      return updated;
    });
  };

  const handleSend = async (rawText?: string) => {
    const clean = (rawText ?? input).trim();
    if (!clean || loading) return;

    const currentKey = sessionKey;
    const baseMessages = sessions[currentKey] && sessions[currentKey].length > 0
      ? sessions[currentKey]
      : messages;

    const userMsg: PracticeChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: Date.now(),
    };

    const nextWithUser = [...baseMessages, userMsg];
    persistSession(currentKey, nextWithUser);
    if (rawText === undefined) setInput('');
    setError(null);
    setLoading(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await sendPracticeChat(
        {
          dialect,
          cefrLevel,
          topic,
          messages: baseMessages.slice(-10).map((m) => ({ role: m.role, text: m.text })),
          userMessage: clean,
        },
        controller.signal
      );
      if (controller.signal.aborted) return;

      const assistantMsg: PracticeChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        latin: res.latin,
        englishTranslation: res.englishTranslation,
        correction: res.correction,
        suggestedReplies: res.suggestedReplies,
        timestamp: Date.now(),
      };
      persistSession(currentKey, [...nextWithUser, assistantMsg]);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Oops, couldn’t send that right now. Please try again.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setLoading(false);
    setError(null);
    persistSession(sessionKey, [buildWelcomeMessage(dialect)]);
  };

  const toggleVoice = async () => {
    if (listening) {
      mediaRecorderRef.current?.stop();
      setListening(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not available in this browser.');
      return;
    }
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        setTranscribing(true);
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1];
          if (!base64) {
            setTranscribing(false);
            return;
          }
          try {
            const res = await transcribeAudio(base64, blob.type || 'audio/webm', dialect);
            if (res.text) setInput((prev) => (prev ? `${prev} ${res.text}` : res.text));
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Voice transcription failed.');
          } finally {
            setTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setListening(true);
    } catch {
      setError('Microphone access was denied.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Compact Controls Card */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#009639]/12 dark:bg-[#009639]/25 text-[#007A2E] dark:text-[#4ADE80] font-bold text-sm flex items-center justify-center shrink-0">
              {persona.initial}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <span>Chat with {persona.name}</span>
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  · {persona.city}
                </span>
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Friendly {dialectMeta.name} conversation at CEFR {cefrLevel} ({activeLevelMeta.desc}).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEnglish((v) => !v)}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
              title="Toggle English translations"
            >
              {showEnglish ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{showEnglish ? 'Hide English' : 'Show English'}</span>
            </button>
            <button
              type="button"
              onClick={handleNewChat}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
              title="Restart conversation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New chat</span>
            </button>
          </div>
        </div>

        {/* Dialect selector */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
            Dialect
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[...KURDISH_LANGUAGES, ...REGIONAL_LANGUAGES].map((lang) => {
              const active = dialect === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    abortRef.current?.abort();
                    setLoading(false);
                    setError(null);
                    setDialect(lang.code);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[#009639] text-white border-[#009639]'
                      : 'bg-neutral-50 dark:bg-[#0F141E] text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700 hover:border-[#009639]/50'
                  }`}
                >
                  {lang.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* CEFR Level + Topic */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
              CEFR level
            </div>
            <div className="flex flex-wrap gap-1">
              {CEFR_LEVELS.map((lvl) => {
                const active = cefrLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => {
                      abortRef.current?.abort();
                      setLoading(false);
                      setError(null);
                      setCefrLevel(lvl.id);
                    }}
                    title={lvl.desc}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                      active
                        ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white'
                        : 'bg-neutral-50 dark:bg-[#0F141E] text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="space-y-1.5 sm:w-56">
            <span className="block text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
              Topic
            </span>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#009639]/30"
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Chat Messages Area */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 overflow-hidden shadow-sm flex flex-col">
        <div className="h-[3px] w-full flex">
          <div className="flex-1 bg-[#ED1C24]" />
          <div className="flex-[0.6] bg-[#F7C843]" />
          <div className="flex-1 bg-[#009639]" />
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[52vh] min-h-[280px] overflow-y-auto bg-neutral-50/40 dark:bg-[#0F141E]/50">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className="space-y-2">
                {!isUser && msg.correction && (
                  <div className="max-w-[92%] sm:max-w-[82%] ml-9 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 px-3.5 py-2.5 text-xs space-y-1">
                    <div className="font-semibold text-amber-800 dark:text-amber-300">
                      Friendly tip from {persona.name}
                    </div>
                    <div
                      dir={dialectMeta.direction}
                      className={`text-sm font-medium text-neutral-900 dark:text-white ${
                        dialectMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                      }`}
                    >
                      {msg.correction.improved}
                    </div>
                    <div className="text-amber-900/80 dark:text-amber-200/80">
                      {msg.correction.tip}
                    </div>
                  </div>
                )}

                <div className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {!isUser && (
                    <div className="w-7 h-7 rounded-full bg-[#009639]/12 dark:bg-[#009639]/25 text-[#007A2E] dark:text-[#4ADE80] font-bold text-xs flex items-center justify-center shrink-0 mb-0.5">
                      {persona.initial}
                    </div>
                  )}
                  <div
                    className={`max-w-[86%] sm:max-w-[78%] rounded-2xl px-4 py-3 space-y-1.5 shadow-sm ${
                      isUser
                        ? 'bg-[#009639] text-white rounded-br-md'
                        : 'bg-white dark:bg-[#161C28] border border-neutral-200/80 dark:border-neutral-700/80 text-neutral-900 dark:text-white rounded-bl-md'
                    }`}
                  >
                    <div
                      dir={isUser ? 'auto' : dialectMeta.direction}
                      className={`text-base font-medium leading-relaxed whitespace-pre-wrap ${
                        dialectMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                      }`}
                    >
                      {msg.text}
                    </div>

                    {!isUser && msg.latin && msg.latin !== msg.text && (
                      <div className="text-xs text-neutral-600 dark:text-neutral-300">
                        {msg.latin}
                      </div>
                    )}

                    {!isUser && showEnglish && msg.englishTranslation && (
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                        {msg.englishTranslation}
                      </div>
                    )}

                    {!isUser && (
                      <div className="pt-1 flex items-center justify-between gap-2">
                        <AudioButton
                          text={msg.text}
                          language={dialect}
                          latinFallback={msg.latin}
                          size="sm"
                        />
                        <span className="text-[10px] text-neutral-400">
                          {persona.name} · {dialectMeta.name}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-end gap-2 justify-start">
              <div className="w-7 h-7 rounded-full bg-[#009639]/12 dark:bg-[#009639]/25 text-[#007A2E] dark:text-[#4ADE80] font-bold text-xs flex items-center justify-center shrink-0">
                {persona.initial}
              </div>
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md px-4 py-2.5 bg-white dark:bg-[#161C28] border border-neutral-200/80 dark:border-neutral-700/80 text-xs text-neutral-500 dark:text-neutral-400">
                <span>{persona.name} is typing</span>
                <span className="inline-flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#009639] animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#009639] animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#009639] animate-bounce [animation-delay:300ms]" />
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-[#ED1C24]/10 border border-[#ED1C24]/25 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Suggested Quick Replies */}
        {!loading && lastAssistant?.suggestedReplies && lastAssistant.suggestedReplies.length > 0 && (
          <div className="px-4 py-2.5 border-t border-neutral-100 dark:border-neutral-800 bg-white dark:bg-[#131823]">
            <div className="flex flex-wrap gap-1.5">
              {lastAssistant.suggestedReplies.map((sug, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(sug.text)}
                  title={`${sug.latin} — ${sug.meaning}`}
                  className="px-3 py-1.5 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 hover:border-[#009639] text-left transition-colors cursor-pointer"
                >
                  <div
                    dir={dialectMeta.direction}
                    className={`text-xs font-medium text-neutral-900 dark:text-white ${
                      dialectMeta.direction === 'rtl' ? 'font-rtl-script' : ''
                    }`}
                  >
                    {sug.text}
                  </div>
                  {showEnglish && sug.meaning && (
                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                      {sug.meaning}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 sm:p-4 border-t border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-[#131823] flex items-center gap-2"
        >
          <button
            type="button"
            onClick={toggleVoice}
            title={listening ? 'Stop recording' : 'Speak'}
            aria-label={listening ? 'Stop voice recording' : 'Record voice message'}
            className={`h-10 w-10 inline-flex items-center justify-center rounded-xl shrink-0 transition-colors cursor-pointer ${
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
          </button>

          <input
            type="text"
            dir="auto"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Write in ${dialectMeta.name} or English…`}
            className="flex-1 h-10 px-3.5 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#009639]/30 focus:border-[#009639]"
          />

          <button
            type="submit"
            disabled={!input.trim() || loading}
            aria-label="Send message"
            className="h-10 px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#009639] text-white text-xs font-semibold hover:bg-[#007d30] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
