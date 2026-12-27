import { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  GraduationCap,
  Languages,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { KurdifyLogo } from './components/KurdifyLogo';
import { TranslateView } from './components/TranslateView';
import { DialectsView } from './components/DialectsView';
import { DialectChatView } from './components/DialectChatView';
import { PronunciationView } from './components/PronunciationView';
import { ConversationView } from './components/ConversationView';
import { LearningView } from './components/LearningView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import {
  loadHistory,
  loadSavedDictionary,
  loadSavedTranslations,
  loadSettings,
  saveHistory,
  saveSavedDictionary,
  saveSavedTranslations,
  saveSettings,
} from './lib/storage';
import type {
  AppSettings,
  HistoryItem,
  LanguageCode,
  NavSection,
  SavedDictionaryWord,
  SavedTranslation,
  SourceLanguageCode,
  TranslationResult,
} from './types';

const NAV_ITEMS: { id: NavSection; label: string; subtitle: string; icon: typeof Languages }[] = [
  { id: 'translate', label: 'Translate', subtitle: 'Direct translation across 14 languages & 182 directional pairs', icon: Languages },
  { id: 'dialects', label: 'Kurdish Dialects', subtitle: 'Compare Sorani, Kurmanji, Hawrami, Zazaki, Kalhuri, Laki & Luri', icon: Languages },
  { id: 'chat', label: 'Practice Chat', subtitle: 'Chat casually with a friendly Kurdish speaker (CEFR A1–C2)', icon: Sparkles },
  { id: 'pronunciation', label: 'Pronunciation', subtitle: 'Latin romanization, IPA transcription & honest voice playback', icon: Volume2 },
  { id: 'conversation', label: 'Conversation', subtitle: 'Live bilingual two-speaker translation with voice input', icon: MessageSquare },
  { id: 'learning', label: 'Learning', subtitle: 'Daily words, phrasebook & comparative Kurdish grammar', icon: GraduationCap },
  { id: 'history', label: 'History', subtitle: 'Your recent translations saved locally on this device', icon: Clock },
  { id: 'settings', label: 'Settings', subtitle: 'Appearance, defaults, saved items & backups', icon: Settings },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('translate');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [savedTranslations, setSavedTranslations] = useState<SavedTranslation[]>(() => loadSavedTranslations());
  const [savedDictionary, setSavedDictionary] = useState<SavedDictionaryWord[]>(() => loadSavedDictionary());
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());

  const [prefill, setPrefill] = useState<{
    text: string;
    sourceLang: SourceLanguageCode;
    targetLang: LanguageCode;
    nonce: number;
  } | null>(null);
  const [dialectCompareText, setDialectCompareText] = useState<string | undefined>(undefined);

  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  useEffect(() => {
    saveSettings(settings);
    setIsDark(document.documentElement.classList.contains('dark'));
  }, [settings]);

  const toggleQuickTheme = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    setSettings((prev) => ({ ...prev, theme: nextTheme }));
  };

  const handleSaveTranslation = useCallback((result: TranslationResult) => {
    setSavedTranslations((prev) => {
      const exists = prev.find(
        (s) => s.sourceText === result.sourceText && s.targetLanguage === result.targetLanguage
      );
      const next = exists
        ? prev.filter((s) => s.id !== exists.id)
        : [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              sourceText: result.sourceText,
              sourceLanguage: result.detectedLanguage,
              targetLanguage: result.targetLanguage,
              translation: result.translation,
              latinPronunciation: result.latinPronunciation,
              ipa: result.ipa,
              style: result.style,
              confidence: result.confidence,
              notes: result.notes,
              createdAt: Date.now(),
            },
            ...prev,
          ];
      saveSavedTranslations(next);
      return next;
    });
  }, []);

  const isTranslationSaved = useCallback(
    (sourceText: string, targetLang: LanguageCode) =>
      savedTranslations.some((s) => s.sourceText === sourceText && s.targetLanguage === targetLang),
    [savedTranslations]
  );

  const handleAddHistory = useCallback((result: TranslationResult) => {
    setHistory((prev) => {
      const filtered = prev.filter(
        (h) => !(h.sourceText === result.sourceText && h.targetLanguage === result.targetLanguage)
      );
      const next: HistoryItem[] = [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sourceText: result.sourceText,
          sourceLanguage: result.detectedLanguage,
          targetLanguage: result.targetLanguage,
          translation: result.translation,
          latinPronunciation: result.latinPronunciation,
          ipa: result.ipa,
          style: result.style,
          timestamp: Date.now(),
        },
        ...filtered,
      ].slice(0, 150);
      saveHistory(next);
      return next;
    });
  }, []);

  const handleCompareDialects = (text: string) => {
    setDialectCompareText(text);
    setActiveNav('dialects');
  };

  const handleOpenInTranslator = (text: string, sourceLang: SourceLanguageCode, targetLang: LanguageCode) => {
    setPrefill({ text, sourceLang, targetLang, nonce: Date.now() });
    setActiveNav('translate');
  };

  const activeMeta = NAV_ITEMS.find((n) => n.id === activeNav) || NAV_ITEMS[0];

  const handleNavClick = (id: NavSection) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F8F9FB] dark:bg-[#0B0E14] text-[#111827] dark:text-[#F3F4F6]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[248px] lg:shrink-0 flex-col border-r border-neutral-200/80 dark:border-neutral-800/90 bg-white dark:bg-[#0F131C] sticky top-0 h-screen">
        <div className="px-5 py-5 flex items-center gap-3">
          <KurdifyLogo size={34} />
          <div className="min-w-0">
            <div className="text-base font-extrabold tracking-tight text-neutral-900 dark:text-white leading-tight whitespace-nowrap">
              Kurdish Language
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 whitespace-nowrap">
              One Language Family.
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            const count =
              item.id === 'settings'
                ? savedTranslations.length + savedDictionary.length
                : item.id === 'history'
                ? history.length
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#009639]/10 text-[#007A2E] dark:text-[#4ADE80] font-semibold'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100/80 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#009639] dark:text-[#4ADE80]' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {count > 0 && (
                  <span className="text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-100 dark:border-neutral-800/80 text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
          <div className="font-semibold text-neutral-700 dark:text-neutral-300">
            10 Languages · 90 Pairs
          </div>
          <div>Many Voices. Your World.</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white dark:bg-[#0F131C] h-full flex flex-col border-r border-neutral-200 dark:border-neutral-800 z-10 shadow-xl">
            <div className="px-5 py-4 flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center gap-2.5">
                <KurdifyLogo size={30} />
                <span className="text-base font-extrabold tracking-tight text-neutral-900 dark:text-white">
                  Kurdish Language
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#009639]/10 text-[#007A2E] dark:text-[#4ADE80] font-semibold'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Single-Row Top Header */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-white/90 dark:bg-[#0B0E14]/90 backdrop-blur-md border-b border-neutral-200/80 dark:border-neutral-800/80">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden min-w-0">
              <KurdifyLogo size={26} />
              <span className="text-sm sm:text-base font-extrabold tracking-tight text-neutral-900 dark:text-white whitespace-nowrap truncate">
                Kurdish Language
              </span>
            </div>
            <h1 className="hidden lg:block text-sm sm:text-base font-bold text-neutral-900 dark:text-white truncate">
              {activeMeta.label}
            </h1>
            <span className="hidden xl:inline text-xs text-neutral-500 dark:text-neutral-400 truncate">
              · {activeMeta.subtitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleQuickTheme}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#F7C843]" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Scroll Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeNav === 'translate' && (
            <TranslateView
              settings={settings}
              onSaveTranslation={handleSaveTranslation}
              isTranslationSaved={isTranslationSaved}
              onAddHistory={handleAddHistory}
              onCompareDialects={handleCompareDialects}
              prefill={prefill}
            />
          )}

          {activeNav === 'dialects' && (
            <DialectsView
              initialText={dialectCompareText}
              onTranslateWithTarget={(text, target) => handleOpenInTranslator(text, 'auto', target)}
            />
          )}

          {activeNav === 'chat' && <DialectChatView />}

          {activeNav === 'pronunciation' && <PronunciationView />}

          {activeNav === 'conversation' && <ConversationView />}

          {activeNav === 'learning' && <LearningView />}

          {activeNav === 'history' && (
            <HistoryView
              history={history}
              onClearHistory={() => {
                setHistory([]);
                saveHistory([]);
              }}
              onRemoveItem={(id) => {
                setHistory((prev) => {
                  const next = prev.filter((h) => h.id !== id);
                  saveHistory(next);
                  return next;
                });
              }}
              onOpenItem={(item) =>
                handleOpenInTranslator(item.sourceText, item.sourceLanguage, item.targetLanguage)
              }
              onSaveItem={(item) =>
                handleSaveTranslation({
                  sourceText: item.sourceText,
                  sourceLanguage: item.sourceLanguage,
                  detectedLanguage: item.sourceLanguage,
                  targetLanguage: item.targetLanguage,
                  style: item.style,
                  translation: item.translation,
                  latinPronunciation: item.latinPronunciation,
                  ipa: item.ipa,
                  isDirectPair: true,
                  confidence: 'high',
                  scriptLabel: '',
                  timestamp: item.timestamp,
                })
              }
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={setSettings}
              onDataReset={() => {
                setSavedTranslations(loadSavedTranslations());
                setSavedDictionary(loadSavedDictionary());
                setHistory(loadHistory());
                setSettings(loadSettings());
              }}
              savedTranslations={savedTranslations}
              savedDictionary={savedDictionary}
              onRemoveTranslation={(id) => {
                setSavedTranslations((prev) => {
                  const next = prev.filter((s) => s.id !== id);
                  saveSavedTranslations(next);
                  return next;
                });
              }}
              onRemoveDictionaryWord={(id) => {
                setSavedDictionary((prev) => {
                  const next = prev.filter((w) => w.id !== id);
                  saveSavedDictionary(next);
                  return next;
                });
              }}
              onOpenTranslation={(item) =>
                handleOpenInTranslator(item.sourceText, item.sourceLanguage, item.targetLanguage)
              }
            />
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="hidden lg:flex items-center justify-between px-8 py-4 border-t border-neutral-200/60 dark:border-neutral-800/60 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Kurdish Language — Your Languages. Your Voice. Your World.</span>
          <span>Sorani · Kurmanji · Hawrami · Zazaki · Kalhuri · Luri · English · Persian · Arabic · Turkish</span>
        </footer>
      </div>

      {/* Compact Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-[#0F131C]/95 backdrop-blur-md border-t border-neutral-200/90 dark:border-neutral-800 grid grid-cols-4"
      >
        {([
          { id: 'translate', label: 'Translate', icon: Languages },
          { id: 'dialects', label: 'Dialects', icon: Languages },
          { id: 'learning', label: 'Learn', icon: GraduationCap },
          { id: 'chat', label: 'Chat', icon: Sparkles },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          const active = activeNav === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavClick(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'text-[#009639] dark:text-[#4ADE80]'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
