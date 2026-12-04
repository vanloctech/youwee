import { MAX_AUDIO_LANGS } from '@/lib/download-settings';
import type { AudioTrackMode } from '@/lib/types';

/** Common dubbed-audio languages offered in the global audio track setting. */
export const COMMON_AUDIO_LANGUAGE_CODES = [
  'en',
  'vi',
  'zh-Hans',
  'zh-Hant',
  'ja',
  'ko',
  'th',
  'id',
  'hi',
  'ar',
  'es',
  'pt',
  'fr',
  'de',
  'it',
  'ru',
  'tr',
  'pl',
];

/** Localized display name for a language code, falling back to the code itself. */
export function getAudioLanguageName(code: string, uiLanguage: string): string {
  try {
    const names = new Intl.DisplayNames([uiLanguage, 'en'], { type: 'language' });
    const name = names.of(code);
    if (name && name.toLowerCase() !== code.toLowerCase()) {
      return name;
    }
  } catch {
    // Invalid code or Intl.DisplayNames unsupported: fall through.
  }
  return code.toUpperCase();
}

/** Toggle a language in an ordered selection, keeping the backend limit. */
export function toggleAudioLanguage(selected: string[], code: string): string[] {
  if (selected.includes(code)) {
    return selected.filter((lang) => lang !== code);
  }
  if (selected.length >= MAX_AUDIO_LANGS) {
    return selected;
  }
  return [...selected, code];
}

/** True when the selection changes the downloaded audio (not the original track). */
export function isAudioTrackSelectionActive(
  mode: AudioTrackMode | undefined,
  langs: string[] | undefined,
): boolean {
  return !!mode && mode !== 'original' && !!langs && langs.length > 0;
}

/** Display form of a language code: "vi" → "VI", "zh-Hans" → "ZH-Hans". */
export function formatAudioLanguageCode(code: string): string {
  const [primary, ...rest] = code.split('-');
  return [primary.toUpperCase(), ...rest].join('-');
}

/** Short label such as "VI", "VI → EN" (preferred) or "VI + EN" (multi-track). */
export function formatAudioTrackSummary(mode: AudioTrackMode, langs: string[]): string {
  const separator = mode === 'multi' ? ' + ' : ' → ';
  return langs.map(formatAudioLanguageCode).join(separator);
}
