import type { LanguageCode } from '../types';
import { getLanguage } from './languages';
import { synthesizeSpeech } from './api';

let currentAudio: HTMLAudioElement | null = null;
const ttsCache = new Map<string, { url: string; note?: string; isSynthetic: boolean }>();

export function stopAllAudio(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export async function playTextAudio(params: {
  text: string;
  language: LanguageCode;
  slow?: boolean;
  speed?: number;
  latinFallback?: string;
}): Promise<{ method: 'native' | 'ai_tts' | 'browser_fallback'; note?: string }> {
  const { text, language, slow = false, speed = 1 } = params;
  const cleanText = text.trim();
  if (!cleanText) return { method: 'native' };

  stopAllAudio();
  const meta = getLanguage(language);
  const effectiveRate = slow ? 0.68 : Math.min(Math.max(speed, 0.7), 1.3);

  // For English, Arabic, and Turkish, try crisp browser native voice first
  if (meta.audioTier === 'native_browser' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const voices = window.speechSynthesis.getVoices();
    const langPrefix = meta.browserVoiceLang.split('-')[0];
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix.toLowerCase()));
    if (match) {
      return new Promise((resolve) => {
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.voice = match;
        utterance.lang = match.lang;
        utterance.rate = effectiveRate;
        utterance.onend = () => resolve({ method: 'native' });
        utterance.onerror = () => resolve({ method: 'native', note: 'Browser voice playback stopped.' });
        window.speechSynthesis.speak(utterance);
      });
    }
  }

  // Otherwise use Gemini 3.8 Flash Lite TTS via backend (cached in memory for instant replay)
  const cacheKey = `${language}:${slow ? 'slow' : 'norm'}:${cleanText}`;
  let cached = ttsCache.get(cacheKey);

  if (!cached) {
    try {
      const res = await synthesizeSpeech(cleanText, language, slow);
      const byteChars = atob(res.audioBase64);
      const byteArray = new Uint8Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteArray[i] = byteChars.charCodeAt(i);
      }
      const blob = new Blob([byteArray], { type: res.mimeType || 'audio/wav' });
      const url = URL.createObjectURL(blob);
      cached = { url, note: res.note, isSynthetic: res.isSynthetic };
      if (ttsCache.size > 40) {
        const oldest = ttsCache.keys().next().value;
        if (oldest) {
          const oldEntry = ttsCache.get(oldest);
          if (oldEntry) URL.revokeObjectURL(oldEntry.url);
          ttsCache.delete(oldest);
        }
      }
      ttsCache.set(cacheKey, cached);
    } catch {
      // Honest browser fallback if TTS fails
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(params.latinFallback || cleanText);
        utterance.lang = meta.browserVoiceLang;
        utterance.rate = effectiveRate;
        window.speechSynthesis.speak(utterance);
        return {
          method: 'browser_fallback',
          note: 'Using approximate device voice fallback. Rely on Latin/IPA guidance for accurate pronunciation.',
        };
      }
      throw new Error('Audio playback is unavailable right now.');
    }
  }

  return new Promise((resolve, reject) => {
    const audio = new Audio(cached!.url);
    audio.playbackRate = slow ? 0.85 : effectiveRate;
    currentAudio = audio;
    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null;
      resolve({ method: 'ai_tts', note: cached!.note });
    };
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null;
      reject(new Error('Could not play synthesized audio.'));
    };
    audio.play().catch(reject);
  });
}
