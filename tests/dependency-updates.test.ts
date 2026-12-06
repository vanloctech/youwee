import { describe, expect, test } from 'bun:test';
import {
  collectDependencyUpdates,
  type DependencyId,
  type DependencyUpdateInputs,
  dependenciesToCheck,
  runDependencyUpdates,
} from '../src/lib/dependency-updates';

const appBinary = (version: string) => ({ installed: true, version, is_system: false });
const systemBinary = (version: string) => ({ installed: true, version, is_system: true });
const update = (current: string, latest: string) => ({
  has_update: true,
  current_version: current,
  latest_version: latest,
});
const noUpdate = (version: string) => ({
  has_update: false,
  current_version: version,
  latest_version: version,
});

const base: DependencyUpdateInputs = {
  ytdlpSource: 'app',
  ytdlpChannel: 'stable',
  ytdlpVersion: '2026.10.01',
  ytdlpUsingFallback: false,
  ytdlpLatestVersion: null,
  ytdlpChannelUpdateInfo: null,
  ffmpegSource: 'app',
  ffmpegStatus: appBinary('7.1'),
  ffmpegUpdateInfo: noUpdate('7.1'),
  denoStatus: appBinary('2.5.0'),
  denoUpdateInfo: noUpdate('2.5.0'),
  galleryDlStatus: null,
  galleryDlUpdateInfo: null,
};

describe('collectDependencyUpdates', () => {
  test('returns nothing when everything is up to date', () => {
    expect(collectDependencyUpdates(base)).toEqual([]);
  });

  test('lists every available update in update order', () => {
    const updates = collectDependencyUpdates({
      ...base,
      ytdlpChannelUpdateInfo: {
        channel: 'stable',
        current_version: '2026.10.01',
        latest_version: '2026.11.20',
        update_available: true,
      },
      ffmpegUpdateInfo: update('7.1', '8.0'),
      denoUpdateInfo: update('2.5.0', '2.6.1'),
      galleryDlStatus: appBinary('1.30.0'),
      galleryDlUpdateInfo: update('1.30.0', '1.31.2'),
    });

    expect(updates).toEqual([
      { id: 'ytdlp', currentVersion: '2026.10.01', latestVersion: '2026.11.20' },
      { id: 'ffmpeg', currentVersion: '7.1', latestVersion: '8.0' },
      { id: 'deno', currentVersion: '2.5.0', latestVersion: '2.6.1' },
      { id: 'gallerydl', currentVersion: '1.30.0', latestVersion: '1.31.2' },
    ]);
  });

  test('bundled yt-dlp compares versions without the v prefix', () => {
    const bundled = { ...base, ytdlpChannel: 'bundled' as const };
    expect(collectDependencyUpdates({ ...bundled, ytdlpLatestVersion: 'v2026.10.01' })).toEqual([]);
    expect(collectDependencyUpdates({ ...bundled, ytdlpLatestVersion: '2026.11.20' })).toEqual([
      { id: 'ytdlp', currentVersion: '2026.10.01', latestVersion: '2026.11.20' },
    ]);
  });

  test('ignores update info that belongs to another yt-dlp channel', () => {
    const updates = collectDependencyUpdates({
      ...base,
      ytdlpChannel: 'nightly',
      ytdlpChannelUpdateInfo: {
        channel: 'stable',
        current_version: '2026.10.01',
        latest_version: '2026.11.20',
        update_available: true,
      },
    });
    expect(updates).toEqual([]);
  });

  test('never offers updates for system-managed or missing dependencies', () => {
    const updates = collectDependencyUpdates({
      ...base,
      ytdlpSource: 'system',
      ytdlpChannelUpdateInfo: {
        channel: 'stable',
        current_version: '2026.10.01',
        latest_version: '2026.11.20',
        update_available: true,
      },
      ffmpegSource: 'auto',
      ffmpegStatus: systemBinary('7.0'),
      ffmpegUpdateInfo: update('7.0', '8.0'),
      denoStatus: systemBinary('2.0.0'),
      denoUpdateInfo: update('2.0.0', '2.6.1'),
      galleryDlStatus: { installed: false, version: null, is_system: false },
      galleryDlUpdateInfo: update('1.0.0', '1.31.2'),
    });
    expect(updates).toEqual([]);
  });

  test('a missing channel binary is not reported as an update', () => {
    const updates = collectDependencyUpdates({
      ...base,
      ytdlpUsingFallback: true,
      ytdlpChannelUpdateInfo: {
        channel: 'stable',
        current_version: null,
        latest_version: '2026.11.20',
        update_available: true,
      },
    });
    expect(updates).toEqual([]);
  });
});

describe('dependenciesToCheck', () => {
  test('skips system-managed and not-installed dependencies', () => {
    expect(dependenciesToCheck(base)).toEqual(['ytdlp', 'ffmpeg', 'deno']);
    expect(
      dependenciesToCheck({
        ...base,
        ytdlpSource: 'system',
        ffmpegSource: 'system',
        galleryDlStatus: appBinary('1.30.0'),
      }),
    ).toEqual(['deno', 'gallerydl']);
  });
});

describe('runDependencyUpdates', () => {
  test('updates one at a time in fixed order and keeps going after a failure', async () => {
    const started: DependencyId[] = [];
    const result = await runDependencyUpdates(
      ['gallerydl', 'deno', 'ytdlp', 'ffmpeg'],
      async (id) => {
        if (id === 'ffmpeg') return false;
        if (id === 'deno') throw new Error('network');
        return true;
      },
      (id) => started.push(id),
    );

    expect(started).toEqual(['ytdlp', 'ffmpeg', 'deno', 'gallerydl']);
    expect(result).toEqual({ updated: ['ytdlp', 'gallerydl'], failed: ['ffmpeg', 'deno'] });
  });
});
