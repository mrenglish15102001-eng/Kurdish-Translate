import { useState } from 'react';
import { Loader2, Square, Turtle, Volume2 } from 'lucide-react';
import type { LanguageCode } from '../types';
import { playTextAudio, stopAllAudio } from '../lib/audio';

interface AudioButtonProps {
  text: string;
  language: LanguageCode;
  latinFallback?: string;
  speed?: number;
  showSlow?: boolean;
  label?: string;
  onStatusNote?: (note: string | null) => void;
  size?: 'sm' | 'md';
}

export function AudioButton({
  text,
  language,
  latinFallback,
  speed = 1,
  showSlow = false,
  label,
  onStatusNote,
  size = 'md',
}: AudioButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [activeSlow, setActiveSlow] = useState(false);

  const handlePlay = async (slow: boolean) => {
    if (!text.trim()) return;
    if (status === 'playing' && activeSlow === slow) {
      stopAllAudio();
      setStatus('idle');
      return;
    }
    setActiveSlow(slow);
    setStatus('loading');
    try {
      const result = await playTextAudio({ text, language, slow, speed, latinFallback });
      onStatusNote?.(result.note ?? null);
      setStatus('idle');
    } catch (err) {
      setStatus('idle');
      onStatusNote?.(err instanceof Error ? err.message : 'Audio playback failed.');
    }
  };

  const btnCls =
    size === 'sm'
      ? 'h-8 px-2 text-xs'
      : 'h-9 px-2.5 text-xs';

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => handlePlay(false)}
        disabled={!text.trim()}
        title="Listen to pronunciation"
        aria-label="Listen to pronunciation"
        className={`inline-flex items-center gap-1.5 rounded-lg font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${btnCls}`}
      >
        {status === 'loading' && !activeSlow ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#009639]" />
        ) : status === 'playing' && !activeSlow ? (
          <Square className="w-3.5 h-3.5 text-[#ED1C24] fill-[#ED1C24]" />
        ) : (
          <Volume2 className="w-4 h-4" />
        )}
        {label && <span>{label}</span>}
      </button>

      {showSlow && (
        <button
          type="button"
          onClick={() => handlePlay(true)}
          disabled={!text.trim()}
          title="Play slowly"
          aria-label="Play pronunciation slowly"
          className={`inline-flex items-center gap-1 rounded-lg font-medium text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${btnCls}`}
        >
          {status === 'loading' && activeSlow ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#009639]" />
          ) : (
            <Turtle className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">Slow</span>
        </button>
      )}
    </div>
  );
}
