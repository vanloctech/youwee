import { describe, expect, test } from 'bun:test';
import {
  buildChannelAutoDownloadOptions,
  buildChannelCollectionOptions,
  CHANNELS_OUTPUT_PATH_KEY,
  channelsWithoutFolder,
  loadChannelsOutputPath,
  persistManualChannelDownloadCompletion,
  resolveChannelBaseFolder,
  saveChannelsOutputPath,
  selectAutoDownloadVideos,
} from '../src/contexts/channels/channel-downloads';
import { createDefaultDownloadSettings } from '../src/lib/download-settings';

describe('buildChannelCollectionOptions', () => {
  test('uses the channel name as collection name when auto organize is enabled', () => {
    expect(buildChannelCollectionOptions({ autoOrganizeCollections: true }, '  NCS  ')).toEqual({
      autoOrganizeCollections: true,
      playlistCollectionName: 'NCS',
    });
  });

  test('does not request a collection when disabled or missing a channel name', () => {
    expect(buildChannelCollectionOptions({ autoOrganizeCollections: false }, 'NCS')).toEqual({
      autoOrganizeCollections: false,
      playlistCollectionName: null,
    });
    expect(buildChannelCollectionOptions({ autoOrganizeCollections: true }, '   ')).toEqual({
      autoOrganizeCollections: false,
      playlistCollectionName: null,
    });
  });
});

describe('persistManualChannelDownloadCompletion', () => {
  test('waits for the downloaded status to persist after a successful manual channel download', async () => {
    const calls: string[] = [];
    let releasePersist: (() => void) | null = null;

    const completion = persistManualChannelDownloadCompletion({
      downloadVideo: async () => {
        calls.push('download');
      },
      markDownloaded: async () => {
        calls.push('persist:start');
        await new Promise<void>((resolve) => {
          releasePersist = resolve;
        });
        calls.push('persist:end');
      },
      onPersistError: () => {
        calls.push('persist:error');
      },
    });

    await Promise.resolve();

    expect(calls).toEqual(['download', 'persist:start']);

    let resolved = false;
    completion.then(() => {
      resolved = true;
    });

    await Promise.resolve();
    expect(resolved).toBe(false);

    releasePersist?.();
    await completion;

    expect(resolved).toBe(true);
    expect(calls).toEqual(['download', 'persist:start', 'persist:end']);
  });

  test('does not fail the completed download when persisting the channel status fails', async () => {
    const errors: unknown[] = [];

    await expect(
      persistManualChannelDownloadCompletion({
        downloadVideo: async () => {},
        markDownloaded: async () => {
          throw new Error('db unavailable');
        },
        onPersistError: (error) => {
          errors.push(error);
        },
      }),
    ).resolves.toBeUndefined();

    expect(errors).toHaveLength(1);
    expect(errors[0]).toBeInstanceOf(Error);
  });
});

describe('channel auto-download', () => {
  test('downloads only the videos found in this check', () => {
    const saved = [{ id: 'old-1' }, { id: 'new-1' }, { id: 'old-2' }, { id: 'new-2' }];

    expect(selectAutoDownloadVideos(saved, ['new-1', 'new-2'])).toEqual([
      { id: 'new-1' },
      { id: 'new-2' },
    ]);
    expect(selectAutoDownloadVideos(saved, [])).toEqual([]);
    expect(selectAutoDownloadVideos(saved, undefined)).toEqual([]);
  });

  test('uses the YouTube page subtitle, embed and SponsorBlock settings', () => {
    const settings = createDefaultDownloadSettings({
      subtitleMode: 'manual',
      subtitleLangs: ['en', 'vi'],
      subtitleEmbed: true,
      subtitleFormat: 'srt',
      embedThumbnail: true,
      sponsorBlock: true,
      sponsorBlockMode: 'mark',
      speedLimitEnabled: true,
      speedLimitValue: 2,
      speedLimitUnit: 'M',
    });

    expect(
      buildChannelAutoDownloadOptions(settings, { quality: '1080', format: 'mp4' }),
    ).toMatchObject({
      subtitleMode: 'manual',
      subtitleLangs: 'en,vi',
      subtitleEmbed: true,
      subtitleFormat: 'srt',
      embedMetadata: true,
      embedThumbnail: true,
      sponsorblockRemove: null,
      sponsorblockMark: 'all',
      speedLimit: '2M',
    });
    expect(
      buildChannelAutoDownloadOptions(settings, { quality: 'audio', format: 'mp3' }).subtitleMode,
    ).toBe('off');
  });
});

describe('channel download folders', () => {
  test('a channel folder wins over the Channels default folder', () => {
    expect(resolveChannelBaseFolder('/dl/Politics', '/dl')).toBe('/dl/Politics');
    expect(resolveChannelBaseFolder(null, '/dl')).toBe('/dl');
    expect(resolveChannelBaseFolder('  ', '/dl')).toBe('/dl');
  });

  test('the Channels default folder starts from the YouTube folder, then stays separate', () => {
    const store = new Map<string, string>();
    const previous = globalThis.localStorage;
    globalThis.localStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
      key: () => null,
      length: 0,
    } as Storage;

    try {
      store.set('youwee-settings', JSON.stringify({ outputPath: '/dl/youtube' }));
      expect(loadChannelsOutputPath()).toBe('/dl/youtube');
      expect(store.get(CHANNELS_OUTPUT_PATH_KEY)).toBe('/dl/youtube');

      saveChannelsOutputPath('/dl/channels');
      store.set('youwee-settings', JSON.stringify({ outputPath: '/dl/other' }));
      expect(loadChannelsOutputPath()).toBe('/dl/channels');
    } finally {
      globalThis.localStorage = previous;
    }
  });
});

describe('channelsWithoutFolder', () => {
  test('lists only channels that still follow the Channels default folder', () => {
    const channels = [
      { id: 'a', download_path: '/dl/Politics' },
      { id: 'b', download_path: null },
      { id: 'c', download_path: '  ' },
      { id: 'd' },
    ];

    expect(channelsWithoutFolder(channels).map((channel) => channel.id)).toEqual(['b', 'c', 'd']);
  });
});
