import { useEffect, useRef, useState } from 'react';
import { Database, Download, Monitor, Moon, Sun, Trash2, Upload } from 'lucide-react';
import { SavedView } from './SavedView';
import { LANGUAGES, TRANSLATION_STYLES } from '../lib/languages';
import { clearAllLocalData, clearTranslationCache, exportAllData, importAllData } from '../lib/storage';
import { deleteDataset, listDatasets, uploadDataset } from '../lib/api';
import type {
  AppSettings,
  DatasetRecord,
  LanguageCode,
  SavedDictionaryWord,
  SavedTranslation,
  SourceLanguageCode,
  TranslationStyle,
} from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onDataReset: () => void;
  savedTranslations: SavedTranslation[];
  savedDictionary: SavedDictionaryWord[];
  onRemoveTranslation: (id: string) => void;
  onRemoveDictionaryWord: (id: string) => void;
  onOpenTranslation: (item: SavedTranslation) => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onDataReset,
  savedTranslations,
  savedDictionary,
  onRemoveTranslation,
  onRemoveDictionaryWord,
  onOpenTranslation,
}: SettingsViewProps) {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [datasets, setDatasets] = useState<DatasetRecord[]>([]);
  const [totalRows, setTotalRows] = useState<number>(0);
  const [dsBusy, setDsBusy] = useState(false);
  const [dsStatus, setDsStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [dsName, setDsName] = useState('');
  const [dsSourceHint, setDsSourceHint] = useState<string>('');
  const [dsTargetHint, setDsTargetHint] = useState<string>('');
  const [dsVariety, setDsVariety] = useState('');
  const [dsOrthography, setDsOrthography] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const dsFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listDatasets()
      .then((res) => {
        setDatasets(res.datasets || []);
        setTotalRows(res.totalRows || 0);
      })
      .catch(() => {
        // Silently ignore if offline
      });
  }, []);

  const handleDatasetFile = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = async () => {
      const content = String(reader.result || '');
      if (!content.trim()) {
        setDsStatus({ ok: false, text: 'Selected file is empty.' });
        return;
      }
      setDsBusy(true);
      setDsStatus(null);
      try {
        const res = await uploadDataset({
          fileName: file.name,
          content,
          name: dsName.trim() || undefined,
          sourceLangHint: dsSourceHint || undefined,
          targetLangHint: dsTargetHint || undefined,
          variety: dsVariety.trim() || undefined,
          orthography: dsOrthography.trim() || undefined,
        });
        setDatasets(res.datasets);
        setTotalRows(res.totalRows);
        clearTranslationCache();
        setDsName('');
        setDsVariety('');
        setDsOrthography('');
        if (dsFileRef.current) dsFileRef.current.value = '';
        setDsStatus({
          ok: true,
          text: `Saved ${res.dataset.pairCount.toLocaleString()} pairs (${res.dataset.languages.map((c) => c.toUpperCase()).join(' · ')}) and enabled for all source languages.`,
        });
      } catch (err) {
        setDsStatus({
          ok: false,
          text: err instanceof Error ? err.message : 'Could not add dataset.',
        });
      } finally {
        setDsBusy(false);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleDeleteDataset = async (id: string, label: string) => {
    setDsBusy(true);
    setDsStatus(null);
    try {
      const res = await deleteDataset(id);
      setDatasets(res.datasets);
      setTotalRows(res.totalRows);
      clearTranslationCache();
      setDsStatus({ ok: true, text: `Removed "${label}".` });
    } catch (err) {
      setDsStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'Could not remove dataset.',
      });
    } finally {
      setDsBusy(false);
    }
  };

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: value });
  };

  const handleExport = () => {
    const json = exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kurdify-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup downloaded successfully.');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleImport = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = importAllData(String(reader.result || ''));
      if (res.ok) {
        onDataReset();
        setStatusMsg('Backup restored successfully.');
      } else {
        setStatusMsg(res.error || 'Could not import backup.');
      }
      setTimeout(() => setStatusMsg(null), 3000);
    };
    reader.readAsText(file);
  };

  const handleClearData = () => {
    clearAllLocalData();
    onDataReset();
    setStatusMsg('Local history and saved items cleared.');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Appearance */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-6 space-y-4">
        <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Appearance</h3>
        <div className="flex flex-wrap gap-2">
          {([
            { id: 'light', label: 'Light', icon: Sun },
            { id: 'dark', label: 'Dark', icon: Moon },
            { id: 'system', label: 'System', icon: Monitor },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => update('theme', id)}
              className={`h-10 px-4 inline-flex items-center gap-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                settings.theme === id
                  ? 'border-[#009639] bg-[#009639]/10 text-[#009639] dark:text-[#4ADE80]'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <div>
            <div className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
              Text size
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Increase readability for Sorani, Hawrami, Kalhuri, Luri, and Arabic scripts.
            </div>
          </div>
          <select
            value={settings.fontScale}
            onChange={(e) => update('fontScale', e.target.value as 'normal' | 'large')}
            className="h-9 px-3 rounded-lg bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-800 dark:text-neutral-200"
          >
            <option value="normal">Standard</option>
            <option value="large">Large</option>
          </select>
        </div>
      </div>

      {/* Translation Defaults */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-6 space-y-4">
        <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Translation defaults</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">Default source language</span>
            <select
              value={settings.defaultSourceLang}
              onChange={(e) => update('defaultSourceLang', e.target.value as SourceLanguageCode)}
              className="w-full h-10 px-3 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white"
            >
              <option value="auto">Detect language</option>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">Default target language</span>
            <select
              value={settings.defaultTargetLang}
              onChange={(e) => update('defaultTargetLang', e.target.value as LanguageCode)}
              className="w-full h-10 px-3 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs text-neutral-500 dark:text-neutral-400">Default translation style</span>
          <select
            value={settings.defaultStyle}
            onChange={(e) => update('defaultStyle', e.target.value as TranslationStyle)}
            className="w-full h-10 px-3 rounded-xl bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-white"
          >
            {TRANSLATION_STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} — {s.description}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          {([
            { key: 'autoTranslate', label: 'Instant translation while typing', desc: 'Automatically translates after a brief pause.' },
            { key: 'showLatinPronunciation', label: 'Show Latin pronunciation', desc: 'Displays romanization beneath every result.' },
            { key: 'showIpa', label: 'Show IPA transcription', desc: 'Displays phonetic notation when reliable.' },
            { key: 'showDualScript', label: 'Dual-script mode (Hawrami & Kalhuri)', desc: 'Allows toggling Arabic-based and Latin scripts.' },
            { key: 'autoSaveHistory', label: 'Save translation history locally', desc: 'Stores recent translations in this browser.' },
          ] as const).map((toggle) => (
            <label key={toggle.key} className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                  {toggle.label}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">{toggle.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings[toggle.key])}
                onChange={(e) => update(toggle.key, e.target.checked)}
                className="w-4 h-4 accent-[#009639] cursor-pointer"
              />
            </label>
          ))}
        </div>

        <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-neutral-700 dark:text-neutral-200">Playback speed</span>
            <span className="font-mono-phonetic text-neutral-500">{settings.speechSpeed.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min={0.75}
            max={1.25}
            step={0.05}
            value={settings.speechSpeed}
            onChange={(e) => update('speechSpeed', Number(e.target.value))}
            className="w-full accent-[#009639]"
          />
        </div>
      </div>

      {/* Saved Translations & Offline Items */}
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
            Saved ({savedTranslations.length + savedDictionary.length})
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Your bookmarked translations and saved items stored locally on this device.
          </p>
        </div>
        <SavedView
          savedTranslations={savedTranslations}
          savedDictionary={savedDictionary}
          onRemoveTranslation={onRemoveTranslation}
          onRemoveDictionaryWord={onRemoveDictionaryWord}
          onOpenTranslation={onOpenTranslation}
          onOpenDictionaryWord={() => {}}
        />
      </div>

      {/* Language Datasets (Universal Translation Engine) */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white inline-flex items-center gap-2">
              <Database className="w-4 h-4 text-[#009639]" />
              Language datasets
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
              Upload TSV, CSV, JSON, or TXT translation files for any language or dialect. Every uploaded dataset is stored permanently and used automatically when translating from any source language.
            </p>
          </div>
          {totalRows > 0 && (
            <span className="text-xs font-mono-phonetic text-neutral-500 dark:text-neutral-400 shrink-0">
              {totalRows.toLocaleString()} rows
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <input
            type="text"
            value={dsName}
            onChange={(e) => setDsName(e.target.value)}
            placeholder="Dataset name (optional)"
            className="h-9 px-3 rounded-lg bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-white"
          />
          <input
            type="text"
            value={dsVariety}
            onChange={(e) => setDsVariety(e.target.value)}
            placeholder="Variety or region (optional)"
            className="h-9 px-3 rounded-lg bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-white"
          />
          <select
            value={dsSourceHint}
            onChange={(e) => setDsSourceHint(e.target.value)}
            className="h-9 px-3 rounded-lg bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-white"
          >
            <option value="">Source language: Auto-detect</option>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                Source: {l.name}
              </option>
            ))}
          </select>
          <select
            value={dsTargetHint}
            onChange={(e) => setDsTargetHint(e.target.value)}
            className="h-9 px-3 rounded-lg bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-white"
          >
            <option value="">Target language: Auto-detect</option>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                Target: {l.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={dsOrthography}
            onChange={(e) => setDsOrthography(e.target.value)}
            placeholder="Writing system / orthography (optional)"
            className="h-9 px-3 rounded-lg bg-neutral-50 dark:bg-[#0F141E] border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-white sm:col-span-2"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={dsBusy}
            onClick={() => dsFileRef.current?.click()}
            className="h-9 px-4 inline-flex items-center gap-1.5 rounded-xl bg-[#009639] text-white text-xs font-semibold hover:bg-[#007D2F] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {dsBusy ? 'Processing...' : 'Upload dataset'}
          </button>
          <input
            ref={dsFileRef}
            type="file"
            accept=".tsv,.csv,.json,.jsonl,.ndjson,.txt,text/tab-separated-values,text/csv,application/json,application/x-ndjson,text/plain"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleDatasetFile(file);
            }}
          />
          {dsStatus && (
            <span
              className={`text-xs font-medium ${
                dsStatus.ok ? 'text-[#009639] dark:text-[#4ADE80]' : 'text-[#B91C1C] dark:text-[#FCA5A5]'
              }`}
            >
              {dsStatus.text}
            </span>
          )}
        </div>

        {datasets.length > 0 && (
          <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800">
            {datasets.map((ds) => {
              const langLabels = ds.languages
                .map((code) => LANGUAGES.find((l) => l.code === code)?.name || code.toUpperCase())
                .join(' · ');
              return (
                <div key={ds.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                      {ds.name}
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                      {langLabels} — {ds.pairCount.toLocaleString()} pairs
                      {ds.varieties.length > 0 ? ` · ${ds.varieties.slice(0, 2).join(', ')}` : ''}
                    </div>
                  </div>
                  {ds.isBuiltIn ? (
                    <span className="text-[11px] text-neutral-400 dark:text-neutral-500 shrink-0">
                      Built-in
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={dsBusy}
                      onClick={() => handleDeleteDataset(ds.id, ds.name)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-[#B91C1C] hover:bg-[#ED1C24]/10 transition-colors cursor-pointer shrink-0"
                      title="Remove uploaded dataset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Local Storage & Backup */}
      <div className="rounded-2xl bg-white dark:bg-[#131823] border border-neutral-200/90 dark:border-neutral-800 p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
            Local storage &amp; backup
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
            Your saved translations, offline dictionary, and history are stored privately on this device. Export a JSON backup anytime to move them to another browser.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export backup
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImport(file);
            }}
          />

          <button
            type="button"
            onClick={handleClearData}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-[#ED1C24]/30 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#ED1C24]/10 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear local data
          </button>
        </div>

        {statusMsg && (
          <p className="text-xs font-medium text-[#009639] dark:text-[#4ADE80]">{statusMsg}</p>
        )}
      </div>
    </div>
  );
}
