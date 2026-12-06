import type { DependencySource, YtdlpChannel, YtdlpChannelUpdateInfo } from '@/lib/types';

/** Dependencies the app can update by itself, in the order "Update all" runs them. */
export const UPDATABLE_DEPENDENCIES = ['ytdlp', 'ffmpeg', 'deno', 'gallerydl'] as const;
export type DependencyId = (typeof UPDATABLE_DEPENDENCIES)[number];

export interface DependencyUpdate {
  id: DependencyId;
  currentVersion: string | null;
  latestVersion: string | null;
}

interface BinaryStatus {
  installed: boolean;
  version: string | null;
  is_system: boolean;
}

interface BinaryUpdateInfo {
  has_update: boolean;
  current_version: string | null;
  latest_version: string | null;
}

export interface DependencyUpdateInputs {
  ytdlpSource: DependencySource;
  ytdlpChannel: YtdlpChannel;
  ytdlpVersion: string | null;
  /** Channel binary missing, so the bundled copy is used until it is installed. */
  ytdlpUsingFallback: boolean;
  /** Latest version from the bundled-channel check. */
  ytdlpLatestVersion: string | null;
  ytdlpChannelUpdateInfo: YtdlpChannelUpdateInfo | null;
  ffmpegSource: DependencySource;
  ffmpegStatus: BinaryStatus | null;
  ffmpegUpdateInfo: BinaryUpdateInfo | null;
  denoStatus: BinaryStatus | null;
  denoUpdateInfo: BinaryUpdateInfo | null;
  galleryDlStatus: BinaryStatus | null;
  galleryDlUpdateInfo: BinaryUpdateInfo | null;
}

export function normalizeDependencyVersion(version: string): string {
  return version.trim().replace(/^v/i, '');
}

/** The app only updates copies it manages itself: never system-installed binaries. */
function isAppManagedBinary(status: BinaryStatus | null): status is BinaryStatus {
  return Boolean(status?.installed && !status.is_system);
}

function ytdlpUpdate(inputs: DependencyUpdateInputs): DependencyUpdate | null {
  if (inputs.ytdlpSource === 'system' || !inputs.ytdlpVersion) return null;

  if (inputs.ytdlpChannel === 'bundled') {
    const latest = inputs.ytdlpLatestVersion;
    if (!latest) return null;
    if (normalizeDependencyVersion(latest) === normalizeDependencyVersion(inputs.ytdlpVersion)) {
      return null;
    }
    return { id: 'ytdlp', currentVersion: inputs.ytdlpVersion, latestVersion: latest };
  }

  // A channel binary that is not installed yet is handled by the auto-download, not an update.
  if (inputs.ytdlpUsingFallback) return null;
  const info = inputs.ytdlpChannelUpdateInfo;
  if (!info?.update_available || info.channel !== inputs.ytdlpChannel) return null;
  return {
    id: 'ytdlp',
    currentVersion: info.current_version ?? inputs.ytdlpVersion,
    latestVersion: info.latest_version ?? null,
  };
}

function binaryUpdate(
  id: DependencyId,
  status: BinaryStatus | null,
  info: BinaryUpdateInfo | null,
): DependencyUpdate | null {
  if (!isAppManagedBinary(status) || !info?.has_update) return null;
  return {
    id,
    currentVersion: info.current_version ?? status.version,
    latestVersion: info.latest_version,
  };
}

/** Lists the dependencies that have a newer version the app can install, in update order. */
export function collectDependencyUpdates(inputs: DependencyUpdateInputs): DependencyUpdate[] {
  const updates = [
    ytdlpUpdate(inputs),
    inputs.ffmpegSource === 'system'
      ? null
      : binaryUpdate('ffmpeg', inputs.ffmpegStatus, inputs.ffmpegUpdateInfo),
    binaryUpdate('deno', inputs.denoStatus, inputs.denoUpdateInfo),
    binaryUpdate('gallerydl', inputs.galleryDlStatus, inputs.galleryDlUpdateInfo),
  ];
  return updates.filter((update): update is DependencyUpdate => update !== null);
}

/** Which dependencies "Check all" should ask about. Failed or unknown states are skipped. */
export function dependenciesToCheck(
  inputs: Pick<
    DependencyUpdateInputs,
    | 'ytdlpSource'
    | 'ytdlpVersion'
    | 'ffmpegSource'
    | 'ffmpegStatus'
    | 'denoStatus'
    | 'galleryDlStatus'
  >,
): DependencyId[] {
  const ids: DependencyId[] = [];
  if (inputs.ytdlpSource !== 'system' && inputs.ytdlpVersion) ids.push('ytdlp');
  if (inputs.ffmpegSource !== 'system' && isAppManagedBinary(inputs.ffmpegStatus)) {
    ids.push('ffmpeg');
  }
  if (isAppManagedBinary(inputs.denoStatus)) ids.push('deno');
  if (isAppManagedBinary(inputs.galleryDlStatus)) ids.push('gallerydl');
  return ids;
}

export interface UpdateAllResult {
  updated: DependencyId[];
  failed: DependencyId[];
}

/**
 * Updates the given dependencies one at a time in the fixed order. A failure does not stop
 * the others; the result says which ones were updated and which failed.
 */
export async function runDependencyUpdates(
  ids: DependencyId[],
  update: (id: DependencyId) => Promise<boolean>,
  onStart?: (id: DependencyId) => void,
): Promise<UpdateAllResult> {
  const result: UpdateAllResult = { updated: [], failed: [] };
  for (const id of UPDATABLE_DEPENDENCIES) {
    if (!ids.includes(id)) continue;
    onStart?.(id);
    let ok = false;
    try {
      ok = await update(id);
    } catch {
      ok = false;
    }
    (ok ? result.updated : result.failed).push(id);
  }
  return result;
}
