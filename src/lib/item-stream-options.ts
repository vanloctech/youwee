import type { YtdlpAdvancedOption } from '@/lib/types';

/** Fragment threads offered for a single queue item (yt-dlp --concurrent-fragments). */
export const ITEM_FRAGMENT_THREAD_OPTIONS = [1, 2, 3, 4, 8] as const;
/** Wait at least this long before resuming an HLS download the server refused with 403. */
export const HLS_FORBIDDEN_RETRY_DELAY_SECONDS = 30;

export interface ItemStreamOptions {
  referer?: string;
  concurrentFragments?: number;
}

/** Direct HLS playlist links such as https://cdn.example.com/video/index.m3u8?token=… */
export function isHlsManifestUrl(url: string): boolean {
  try {
    return new URL(url).pathname.toLowerCase().endsWith('.m3u8');
  } catch {
    return false;
  }
}

/** Returns the trimmed referer when it is an http(s) URL, otherwise undefined. */
export function normalizeItemReferer(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim() ?? '';
  if (!trimmed || trimmed.length > 2048 || /\s/.test(trimmed)) return undefined;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

export function normalizeItemFragmentThreads(value: unknown): number | undefined {
  const parsed = typeof value === 'string' ? Number(value) : value;
  if (typeof parsed !== 'number' || !Number.isInteger(parsed)) return undefined;
  return parsed >= 1 && parsed <= 32 ? parsed : undefined;
}

/**
 * Applies a queue item's own referer / fragment threads on top of the global yt-dlp advanced
 * options. Item values replace the matching global ones; other global options are kept only
 * when advanced options are enabled globally.
 */
export function applyItemStreamOptions(
  globalEnabled: boolean,
  globalOptions: YtdlpAdvancedOption[],
  itemOptions: ItemStreamOptions,
): { enabled: boolean; options: YtdlpAdvancedOption[] } {
  const referer = normalizeItemReferer(itemOptions.referer);
  const threads = normalizeItemFragmentThreads(itemOptions.concurrentFragments);
  if (!referer && !threads) {
    return { enabled: globalEnabled, options: globalOptions };
  }

  const options = (globalEnabled ? globalOptions : []).filter(
    (option) =>
      !(referer && option.id === 'referer') && !(threads && option.id === 'concurrentFragments'),
  );
  if (referer) options.push({ id: 'referer', value: referer });
  if (threads) options.push({ id: 'concurrentFragments', value: String(threads) });
  return { enabled: true, options };
}

/** The server refused the request (HTTP 403), which HLS hosts use to throttle fast downloads. */
export function isForbiddenDownloadError(message: string): boolean {
  return /\b403\b|forbidden/i.test(message);
}

/** Halve the fragment threads for the next attempt, never below 1. */
export function reduceFragmentThreads(current: number | undefined): number {
  return Math.max(1, Math.floor((current ?? 1) / 2));
}
