import { describe, expect, test } from 'bun:test';
import { buildRedownloadOptions, toRedownloadQuality } from '../src/lib/history-redownload';

const youtubeEntry = {
  url: 'https://www.youtube.com/watch?v=abc',
  quality: '1080p',
  format: 'mp4',
};

describe('toRedownloadQuality', () => {
  test('maps Library quality labels to downloader values', () => {
    expect(toRedownloadQuality('1080p')).toBe('1080');
    expect(toRedownloadQuality('4K')).toBe('4k');
    expect(toRedownloadQuality('Audio')).toBe('audio');
    expect(toRedownloadQuality('Best')).toBe('best');
    expect(toRedownloadQuality(undefined)).toBe('best');
  });
});

describe('buildRedownloadOptions', () => {
  test('YouTube entries follow the current YouTube subtitle and embed settings', () => {
    const options = buildRedownloadOptions(
      youtubeEntry,
      {
        subtitleMode: 'auto',
        subtitleLangs: ['en', 'vi'],
        subtitleEmbed: true,
        subtitleFormat: 'srt',
        embedThumbnail: true,
        embedMetadata: true,
        videoCodec: 'h264',
        audioBitrate: '320',
        sponsorBlock: true,
        sponsorBlockMode: 'remove',
        speedLimitEnabled: true,
        speedLimitValue: 5,
        speedLimitUnit: 'M',
      },
      { subtitleMode: 'off' },
    );

    expect(options).toMatchObject({
      quality: '1080',
      format: 'mp4',
      subtitleMode: 'auto',
      subtitleLangs: 'en,vi',
      subtitleEmbed: true,
      subtitleFormat: 'srt',
      embedThumbnail: true,
      embedMetadata: true,
      videoCodec: 'h264',
      audioBitrate: '320',
      sponsorblockRemove: 'all',
      sponsorblockMark: null,
      speedLimit: '5M',
      downloadSections: null,
    });
  });

  test('other sites follow the Universal subtitle settings', () => {
    const options = buildRedownloadOptions(
      { url: 'https://www.bilibili.com/video/BV1', quality: '720p', format: 'mkv' },
      { subtitleMode: 'auto', embedThumbnail: true },
      { subtitleMode: 'manual', subtitleLangs: ['zh-Hans'], subtitleEmbed: true },
    );

    expect(options.subtitleMode).toBe('manual');
    expect(options.subtitleLangs).toBe('zh-Hans');
    expect(options.subtitleEmbed).toBe(true);
    expect(options.embedThumbnail).toBe(true);
    expect(options.audioTrackMode).toBeNull();
  });

  test('audio-only entries never request subtitles', () => {
    const options = buildRedownloadOptions(
      { ...youtubeEntry, quality: 'Audio', format: 'mp3' },
      { subtitleMode: 'auto' },
      {},
    );

    expect(options.quality).toBe('audio');
    expect(options.subtitleMode).toBe('off');
  });

  test('a cut entry downloads the same time range again', () => {
    const options = buildRedownloadOptions({ ...youtubeEntry, time_range: '00:10-01:00' }, {}, {});

    expect(options.downloadSections).toBe('*00:10-01:00');
  });
});
