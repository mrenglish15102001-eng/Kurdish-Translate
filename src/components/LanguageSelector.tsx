import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { INTERNATIONAL_LANGUAGES, KURDISH_LANGUAGES, REGIONAL_LANGUAGES, getLanguage } from '../lib/languages';
import type { LanguageCode, SourceLanguageCode } from '../types';

interface LanguageSelectorProps {
  value: SourceLanguageCode;
  onChange: (value: SourceLanguageCode) => void;
  allowAuto?: boolean;
  label?: string;
  align?: 'left' | 'right';
}

export function LanguageSelector({
  value,
  onChange,
  label,
  align = 'left',
}: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const [effectiveAlign, setEffectiveAlign] = useState<'left' | 'right'>(align);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleOpen = () => {
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const menuWidth = Math.min(320, window.innerWidth - 32);
      if (align === 'right') {
        const spaceOnLeft = rect.right - 16;
        setEffectiveAlign(spaceOnLeft >= menuWidth ? 'right' : 'left');
      } else {
        const spaceOnRight = window.innerWidth - rect.left - 16;
        setEffectiveAlign(spaceOnRight >= menuWidth ? 'left' : 'right');
      }
    }
    setOpen((o) => !o);
  };

  const resolvedCode: LanguageCode = value === 'auto' ? 'ckb' : value;
  const currentLabel = getLanguage(resolvedCode).name;
  const currentNative = getLanguage(resolvedCode).nativeName;

  const filteredKurdish = KURDISH_LANGUAGES;
  const filteredRegional = REGIONAL_LANGUAGES;
  const filteredIntl = INTERNATIONAL_LANGUAGES;

  const handleSelect = (code: SourceLanguageCode) => {
    onChange(code);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={label || 'Select language'}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800/80 transition-colors cursor-pointer min-h-[40px]"
      >
        <span className="whitespace-nowrap truncate max-w-[160px] sm:max-w-[200px]">
          {currentLabel}
        </span>
        {currentNative && currentNative !== currentLabel && (
          <span
            className="hidden sm:inline text-xs font-normal text-neutral-500 dark:text-neutral-400 font-rtl-script whitespace-nowrap"
          >
            {currentNative}
          </span>
        )}
        <ChevronDown
          className={`w-4 h-4 text-neutral-400 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <>
          <div
            className="sm:hidden fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          />
          <div
            className={`fixed left-4 right-4 top-1/2 -translate-y-1/2 z-50 sm:absolute sm:top-full sm:translate-y-0 sm:mt-2 sm:w-[min(320px,calc(100vw-2rem))] rounded-xl bg-white dark:bg-[#161C28] border border-neutral-200 dark:border-neutral-700/80 shadow-xl overflow-hidden animate-fade-up ${
              effectiveAlign === 'right' ? 'sm:left-auto sm:right-0' : 'sm:left-0 sm:right-auto'
            }`}
          >
            <div className="max-h-[70vh] sm:max-h-[min(360px,55vh)] overflow-y-auto p-1.5">
            {filteredKurdish.length > 0 && (
              <div>
                <div className="px-3 py-1 text-[11px] font-semibold tracking-wide text-neutral-500 dark:text-neutral-400">
                  Kurdish languages &amp; dialects
                </div>
                {filteredKurdish.map((lang) => {
                  const selected = value === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleSelect(lang.code)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#009639]/10 text-[#009639] dark:text-[#4ADE80]'
                          : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/70 text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-medium">{lang.shortName}</span>
                          <span
                            dir={lang.direction}
                            className={`text-xs text-neutral-500 dark:text-neutral-400 ${
                              lang.direction === 'rtl' ? 'font-rtl-script' : ''
                            }`}
                          >
                            {lang.nativeName}
                          </span>
                        </div>
                      </div>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            {filteredRegional.length > 0 && (
              <div className="mt-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <div className="px-3 py-1 text-[11px] font-semibold tracking-wide text-neutral-500 dark:text-neutral-400">
                  Related regional languages
                </div>
                {filteredRegional.map((lang) => {
                  const selected = value === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleSelect(lang.code)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#009639]/10 text-[#009639] dark:text-[#4ADE80]'
                          : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/70 text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-medium">{lang.name}</span>
                          <span
                            dir={lang.direction}
                            className={`text-xs text-neutral-500 dark:text-neutral-400 ${
                              lang.direction === 'rtl' ? 'font-rtl-script' : ''
                            }`}
                          >
                            {lang.nativeName}
                          </span>
                        </div>
                      </div>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            {filteredIntl.length > 0 && (
              <div className="mt-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <div className="px-3 py-1 text-[11px] font-semibold tracking-wide text-neutral-500 dark:text-neutral-400">
                  International languages
                </div>
                {filteredIntl.map((lang) => {
                  const selected = value === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleSelect(lang.code)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#009639]/10 text-[#009639] dark:text-[#4ADE80]'
                          : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/70 text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-medium">{lang.name}</span>
                          <span
                            dir={lang.direction}
                            className={`text-xs text-neutral-500 dark:text-neutral-400 ${
                              lang.direction === 'rtl' ? 'font-rtl-script' : ''
                            }`}
                          >
                            {lang.nativeName}
                          </span>
                        </div>
                      </div>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
