import { describe, expect, test } from 'bun:test';
import {
  applyItemStreamOptions,
  isForbiddenDownloadError,
  isHlsManifestUrl,
  normalizeItemFragmentThreads,
  normalizeItemReferer,
  reduceFragmentThreads,
} from '../src/lib/item-stream-options';

describe('isHlsManifestUrl', () => {
  test('detects .m3u8 paths with or without a query string', () => {
    expect(isHlsManifestUrl('https://cdn.example.com/v/index.m3u8')).toBe(true);
    expect(isHlsManifestUrl('https://cdn.example.com/v/INDEX.M3U8?token=abc')).toBe(true);
  });

  test('ignores pages and links that only mention m3u8 in the query', () => {
    expect(isHlsManifestUrl('https://example.com/watch?v=1')).toBe(false);
    expect(isHlsManifestUrl('https://example.com/play?src=a.m3u8')).toBe(false);
    expect(isHlsManifestUrl('not a url')).toBe(false);
  });
});

describe('normalizeItemReferer', () => {
  test('keeps http(s) URLs and trims them', () => {
    expect(normalizeItemReferer('  https://example.com/play/1  ')).toBe(
      'https://example.com/play/1',
    );
  });

  test('rejects empty, non-http and malformed values', () => {
    expect(normalizeItemReferer('')).toBeUndefined();
    expect(normalizeItemReferer('ftp://example.com')).toBeUndefined();
    expect(normalizeItemReferer('https://example.com/a b')).toBeUndefined();
    expect(normalizeItemReferer('example.com')).toBeUndefined();
  });
});

describe('normalizeItemFragmentThreads', () => {
  test('accepts integers from 1 to 32', () => {
    expect(normalizeItemFragmentThreads(1)).toBe(1);
    expect(normalizeItemFragmentThreads('4')).toBe(4);
    expect(normalizeItemFragmentThreads(0)).toBeUndefined();
    expect(normalizeItemFragmentThreads(33)).toBeUndefined();
    expect(normalizeItemFragmentThreads(2.5)).toBeUndefined();
  });
});

describe('applyItemStreamOptions', () => {
  const globalOptions = [
    { id: 'referer' as const, value: 'https://global.example.com/' },
    { id: 'concurrentFragments' as const, value: '8' },
    { id: 'sleepRequests' as const, value: '1' },
  ];

  test('returns the global options untouched without item values', () => {
    expect(applyItemStreamOptions(true, globalOptions, {})).toEqual({
      enabled: true,
      options: globalOptions,
    });
    expect(applyItemStreamOptions(false, globalOptions, {})).toEqual({
      enabled: false,
      options: globalOptions,
    });
  });

  test('item values replace the matching global options', () => {
    expect(
      applyItemStreamOptions(true, globalOptions, {
        referer: 'https://site.example.com/play/1',
        concurrentFragments: 2,
      }),
    ).toEqual({
      enabled: true,
      options: [
        { id: 'sleepRequests', value: '1' },
        { id: 'referer', value: 'https://site.example.com/play/1' },
        { id: 'concurrentFragments', value: '2' },
      ],
    });
  });

  test('only item values are sent when advanced options are off globally', () => {
    expect(
      applyItemStreamOptions(false, globalOptions, { referer: 'https://site.example.com/' }),
    ).toEqual({
      enabled: true,
      options: [{ id: 'referer', value: 'https://site.example.com/' }],
    });
  });

  test('invalid item values are ignored', () => {
    expect(applyItemStreamOptions(false, globalOptions, { referer: 'nope' })).toEqual({
      enabled: false,
      options: globalOptions,
    });
  });
});

describe('403 retry helpers', () => {
  test('recognises forbidden errors', () => {
    expect(isForbiddenDownloadError('ERROR: unable to download video data: HTTP Error 403')).toBe(
      true,
    );
    expect(isForbiddenDownloadError('HTTP Error 403: Forbidden')).toBe(true);
    expect(isForbiddenDownloadError('HTTP Error 404: Not Found')).toBe(false);
  });

  test('halves fragment threads down to 1', () => {
    expect(reduceFragmentThreads(8)).toBe(4);
    expect(reduceFragmentThreads(3)).toBe(1);
    expect(reduceFragmentThreads(1)).toBe(1);
    expect(reduceFragmentThreads(undefined)).toBe(1);
  });
});
