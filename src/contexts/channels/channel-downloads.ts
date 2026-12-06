import type { DownloadSettings } from '@/lib/types';

type PersistManualChannelDownloadCompletionInput = {
  downloadVideo: () => Promise<void>;
  markDownloaded: () => Promise<void>;
  onPersistError: (error: unknown) => void;
};

export function buildChannelCollectionOptions(
  settings: Partial<Pick<DownloadSettings, 'autoOrganizeCollections'>>,
  channelName: string | null | undefined,
): { autoOrganizeCollections: boolean; playlistCollectionName: string | null } {
  const trimmedChannelName = channelName?.trim() || '';
  const enabled = settings.autoOrganizeCollections === true && trimmedChannelName.length > 0;

  return {
    autoOrganizeCollections: enabled,
    playlistCollectionName: enabled ? trimmedChannelName : null,
  };
}

export async function persistManualChannelDownloadCompletion({
  downloadVideo,
  markDownloaded,
  onPersistError,
}: PersistManualChannelDownloadCompletionInput): Promise<void> {
  await downloadVideo();

  try {
    await markDownloaded();
  } catch (error) {
    onPersistError(error);
  }
}

/** The Channels page keeps its own default folder, separate from the YouTube page's folder. */
export const CHANNELS_OUTPUT_PATH_KEY = 'youwee-channels-output-path';
const DOWNLOAD_SETTINGS_KEY = 'youwee-settings';

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Returns the Channels default folder. The first time, it starts from the YouTube page's folder
 * and is saved on its own, so later changes on either page no longer affect the other.
 */
export function loadChannelsOutputPath(): string {
  const saved = readStorage(CHANNELS_OUTPUT_PATH_KEY);
  if (saved !== null) return saved;

  let youtubeOutputPath = '';
  try {
    const parsed = JSON.parse(readStorage(DOWNLOAD_SETTINGS_KEY) || '{}') as {
      outputPath?: unknown;
    };
    youtubeOutputPath = typeof parsed.outputPath === 'string' ? parsed.outputPath : '';
  } catch {
    /* ignore */
  }
  if (youtubeOutputPath) saveChannelsOutputPath(youtubeOutputPath);
  return youtubeOutputPath;
}

export function saveChannelsOutputPath(path: string): void {
  try {
    localStorage.setItem(CHANNELS_OUTPUT_PATH_KEY, path);
  } catch {
    /* ignore */
  }
}

/** A followed channel uses its own folder when set, otherwise the Channels default folder. */
export function resolveChannelBaseFolder(
  channelDownloadPath: string | null | undefined,
  channelsDefaultPath: string,
): string {
  return channelDownloadPath?.trim() || channelsDefaultPath;
}

/** Auto-download only the videos found in this check, not older videos still marked "new". */
export function selectAutoDownloadVideos<T extends { id: string }>(
  newVideos: T[],
  videoIds: string[] | undefined,
): T[] {
  if (!videoIds) return [];
  const ids = new Set(videoIds);
  return newVideos.filter((video) => ids.has(video.id));
}

function sponsorBlockInvokeArgs(settings: DownloadSettings): {
  sponsorblockRemove: string | null;
  sponsorblockMark: string | null;
} {
  if (!settings.sponsorBlock) return { sponsorblockRemove: null, sponsorblockMark: null };
  if (settings.sponsorBlockMode === 'remove') {
    return { sponsorblockRemove: 'all', sponsorblockMark: null };
  }
  if (settings.sponsorBlockMode === 'mark') {
    return { sponsorblockRemove: null, sponsorblockMark: 'all' };
  }
  const remove: string[] = [];
  const mark: string[] = [];
  for (const [category, action] of Object.entries(settings.sponsorBlockCategories ?? {})) {
    if (action === 'remove') remove.push(category);
    else if (action === 'mark') mark.push(category);
  }
  return {
    sponsorblockRemove: remove.length > 0 ? remove.join(',') : null,
    sponsorblockMark: mark.length > 0 ? mark.join(',') : null,
  };
}

/**
 * Download options a channel auto-download takes from the YouTube page settings, the same ones
 * a manual Channels download uses. Quality, format, codec, FPS and bitrate come from the channel.
 */
export function buildChannelAutoDownloadOptions(
  settings: DownloadSettings,
  channel: { quality: string; format: string },
) {
  const audioOnly = channel.quality === 'audio' || ['mp3', 'm4a', 'opus'].includes(channel.format);
  return {
    subtitleMode: audioOnly ? 'off' : settings.subtitleMode,
    subtitleLangs: settings.subtitleLangs.join(','),
    subtitleEmbed: settings.subtitleEmbed,
    subtitleFormat: settings.subtitleFormat,
    embedMetadata: settings.embedMetadata,
    embedThumbnail: settings.embedThumbnail,
    speedLimit: settings.speedLimitEnabled
      ? `${settings.speedLimitValue}${settings.speedLimitUnit}`
      : null,
    ...sponsorBlockInvokeArgs(settings),
    useBunRuntime: settings.useBunRuntime,
    useActualPlayerJs: settings.useActualPlayerJs,
    useAria2: settings.useAria2,
    aria2Args: settings.aria2Args,
    ytdlpAdvancedOptionsEnabled: settings.ytdlpAdvancedOptionsEnabled,
    ytdlpAdvancedOptions: settings.ytdlpAdvancedOptions,
    filenameMetadataEnabled: settings.filenameMetadataEnabled,
    filenameMetadataFields: settings.filenameMetadataFields,
    filenameMetadataPosition: settings.filenameMetadataPosition,
  };
}

const CHANNEL_FOLDERS_PINNED_KEY = 'youwee-channel-folders-pinned';

/** Channels that still follow the Channels default folder instead of having their own. */
export function channelsWithoutFolder<T extends { download_path?: string | null }>(
  channels: T[],
): T[] {
  return channels.filter((channel) => !channel.download_path?.trim());
}

export function hasPinnedExistingChannelFolders(): boolean {
  return readStorage(CHANNEL_FOLDERS_PINNED_KEY) === 'true';
}

export function markExistingChannelFoldersPinned(): void {
  try {
    localStorage.setItem(CHANNEL_FOLDERS_PINNED_KEY, 'true');
  } catch {
    /* ignore */
  }
}
