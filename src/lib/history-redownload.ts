import { createDefaultDownloadSettings } from '@/lib/download-settings';
import { isYouTubeUrl } from '@/lib/external-link';
import type { DownloadSettings, HistoryEntry, YtdlpAdvancedOption } from '@/lib/types';
import { createDefaultUniversalSettings, type UniversalSettings } from '@/lib/universal-settings';

const AUDIO_ONLY_FORMATS = new Set(['mp3', 'm4a', 'opus']);

/** Options sent to `download_video` when a Library entry is downloaded again. */
export interface RedownloadInvokeOptions {
  quality: string;
  format: string;
  videoCodec: string;
  preferredFps: string;
  audioBitrate: string;
  audioTrackMode: string | null;
  audioLangs: string | null;
  subtitleMode: string;
  subtitleLangs: string;
  subtitleEmbed: boolean;
  subtitleFormat: string;
  embedMetadata: boolean;
  embedThumbnail: boolean;
  speedLimit: string | null;
  sponsorblockRemove: string | null;
  sponsorblockMark: string | null;
  downloadSections: string | null;
  useBunRuntime: boolean;
  useActualPlayerJs: boolean;
  useAria2: boolean;
  aria2Args: string;
  ytdlpAdvancedOptionsEnabled: boolean;
  ytdlpAdvancedOptions: YtdlpAdvancedOption[];
}

/** Library stores the quality label ("1080p", "4K", "Audio"); the downloader wants "1080", "4k", "audio". */
export function toRedownloadQuality(label: string | undefined): string {
  let quality = label?.trim() || 'best';
  if (quality.endsWith('p')) quality = quality.slice(0, -1);
  const lower = quality.toLowerCase();
  if (['4k', '8k', '2k', 'best', 'audio'].includes(lower)) return lower;
  return quality;
}

export function buildSponsorBlockInvokeArgs(
  settings: Pick<DownloadSettings, 'sponsorBlock' | 'sponsorBlockMode' | 'sponsorBlockCategories'>,
): { remove: string | null; mark: string | null } {
  if (!settings.sponsorBlock) return { remove: null, mark: null };
  if (settings.sponsorBlockMode === 'remove') return { remove: 'all', mark: null };
  if (settings.sponsorBlockMode === 'mark') return { remove: null, mark: 'all' };

  const removeCats: string[] = [];
  const markCats: string[] = [];
  for (const [cat, action] of Object.entries(settings.sponsorBlockCategories ?? {})) {
    if (action === 'remove') removeCats.push(cat);
    else if (action === 'mark') markCats.push(cat);
  }
  return {
    remove: removeCats.length > 0 ? removeCats.join(',') : null,
    mark: markCats.length > 0 ? markCats.join(',') : null,
  };
}

/**
 * Builds the download options for re-downloading a Library entry. The entry keeps its own
 * quality, format and time range; everything else follows the current settings of the page
 * that handles its URL (YouTube or Universal), the same way a fresh download would.
 */
export function buildRedownloadOptions(
  entry: Pick<HistoryEntry, 'url' | 'quality' | 'format' | 'time_range'>,
  savedDownloadSettings: Partial<DownloadSettings>,
  savedUniversalSettings: Partial<UniversalSettings>,
): RedownloadInvokeOptions {
  const download = createDefaultDownloadSettings(savedDownloadSettings);
  const isYouTube = isYouTubeUrl(entry.url);
  const page = isYouTube ? download : createDefaultUniversalSettings(savedUniversalSettings);

  const quality = toRedownloadQuality(entry.quality);
  const format = entry.format || 'mp4';
  const isAudioOnly = quality === 'audio' || AUDIO_ONLY_FORMATS.has(format);
  const sponsorBlock = buildSponsorBlockInvokeArgs(download);
  const timeRange = entry.time_range?.trim().replace(/^\*/, '');

  return {
    quality,
    format,
    videoCodec: page.videoCodec,
    preferredFps: page.preferredFps,
    audioBitrate: page.audioBitrate,
    audioTrackMode: isYouTube ? download.audioTrackMode : null,
    audioLangs: isYouTube ? download.audioLangs.join(',') : null,
    subtitleMode: isAudioOnly ? 'off' : page.subtitleMode,
    subtitleLangs: page.subtitleLangs.join(','),
    subtitleEmbed: page.subtitleEmbed,
    subtitleFormat: page.subtitleFormat,
    embedMetadata: download.embedMetadata,
    embedThumbnail: download.embedThumbnail,
    speedLimit: page.speedLimitEnabled ? `${page.speedLimitValue}${page.speedLimitUnit}` : null,
    sponsorblockRemove: sponsorBlock.remove,
    sponsorblockMark: sponsorBlock.mark,
    downloadSections: timeRange ? `*${timeRange}` : null,
    useBunRuntime: download.useBunRuntime,
    useActualPlayerJs: download.useActualPlayerJs,
    useAria2: download.useAria2,
    aria2Args: download.aria2Args,
    ytdlpAdvancedOptionsEnabled: download.ytdlpAdvancedOptionsEnabled,
    ytdlpAdvancedOptions: download.ytdlpAdvancedOptions,
  };
}
