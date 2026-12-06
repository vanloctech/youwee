import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/ui/toast';
import { useChannels } from '@/contexts/channels-context';
import { useDependencies } from '@/contexts/DependenciesContext';
import { useDownload } from '@/contexts/download-context';
import { useGalleryDl } from '@/contexts/gallerydl-context';
import { useUniversal } from '@/contexts/universal-context';
import type { DependencyId } from '@/lib/dependency-updates';

export const DEPENDENCY_NAMES: Record<DependencyId, string> = {
  ytdlp: 'yt-dlp',
  ffmpeg: 'FFmpeg',
  deno: 'Deno',
  gallerydl: 'gallery-dl',
};

/**
 * Shared "Update all" flow for the sidebar button and Settings → Dependencies. Updating is
 * blocked while any download runs, because the binaries in use would be replaced.
 */
export function useUpdateAllDependencies({
  onOpenDependencies,
}: {
  onOpenDependencies?: () => void;
} = {}) {
  const { t } = useTranslation('common');
  const toast = useToast();
  const {
    availableUpdates,
    isCheckingAllUpdates,
    checkAllUpdates,
    isUpdatingAll,
    updatingDependency,
    updateAllDependencies,
  } = useDependencies();
  const youtube = useDownload();
  const universal = useUniversal();
  const gallery = useGalleryDl();
  const channels = useChannels();

  const isDownloadRunning =
    youtube.isDownloading ||
    universal.isDownloading ||
    gallery.isDownloading ||
    channels.isDownloading;

  const runUpdateAll = useCallback(async () => {
    if (isDownloadRunning || availableUpdates.length === 0) return;
    const { updated, failed } = await updateAllDependencies();
    const names = (ids: DependencyId[]) => ids.map((id) => DEPENDENCY_NAMES[id]).join(', ');

    if (failed.length > 0) {
      toast.error({
        id: 'dependencies-update-all',
        title: t('dependencyUpdates.failedTitle'),
        message: t('dependencyUpdates.failedMessage', { names: names(failed) }),
        durationMs: 10000,
        action: onOpenDependencies
          ? { label: t('dependencyUpdates.openDependencies'), onClick: onOpenDependencies }
          : null,
      });
    } else if (updated.length > 0) {
      toast.success({
        id: 'dependencies-update-all',
        title: t('dependencyUpdates.doneTitle'),
        message: t('dependencyUpdates.doneMessage', { names: names(updated) }),
      });
    }
  }, [
    availableUpdates.length,
    isDownloadRunning,
    onOpenDependencies,
    t,
    toast,
    updateAllDependencies,
  ]);

  return {
    availableUpdates,
    isCheckingAllUpdates,
    checkAllUpdates,
    isUpdatingAll,
    updatingDependency,
    isDownloadRunning,
    runUpdateAll,
  };
}
