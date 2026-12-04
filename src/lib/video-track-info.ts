import { invoke } from '@tauri-apps/api/core';
import { buildCookieProxyInvokeOptions, loadNetworkSettings } from '@/lib/network-config';
import type { VideoInfoResponse } from '@/lib/types';

const cache = new Map<string, Promise<VideoInfoResponse>>();

/**
 * Fetch a video's info for its audio/subtitle track pickers. Concurrent and repeated
 * calls for the same URL share one yt-dlp lookup; failed lookups are not cached.
 */
export function loadVideoTrackInfo(url: string): Promise<VideoInfoResponse> {
  const cached = cache.get(url);
  if (cached) {
    return cached;
  }
  const { cookieSettings, proxySettings } = loadNetworkSettings();
  const request = invoke<VideoInfoResponse>('get_video_info', {
    url,
    ...buildCookieProxyInvokeOptions(cookieSettings, proxySettings),
  });
  cache.set(url, request);
  request.catch(() => {
    if (cache.get(url) === request) {
      cache.delete(url);
    }
  });
  return request;
}
