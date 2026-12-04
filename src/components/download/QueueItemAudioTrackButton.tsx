import { invoke } from '@tauri-apps/api/core';
import { Languages, Loader2, RefreshCw } from 'lucide-react';
import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type AudioTrackLanguageOption,
  AudioTrackPopoverContent,
} from '@/components/shared/AudioTrackPopoverContent';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  COMMON_AUDIO_LANGUAGE_CODES,
  formatAudioTrackSummary,
  getAudioLanguageName,
  isAudioTrackSelectionActive,
  toggleAudioLanguage,
} from '@/lib/audio-tracks';
import { localizeUnknownError } from '@/lib/backend-error';
import { MAX_AUDIO_LANGS } from '@/lib/download-settings';
import { buildCookieProxyInvokeOptions, loadNetworkSettings } from '@/lib/network-config';
import type {
  AudioTrackInfo,
  AudioTrackMode,
  ItemDownloadSettings,
  VideoInfoResponse,
} from '@/lib/types';
import { cn } from '@/lib/utils';

interface QueueItemAudioTrackButtonProps {
  itemId: string;
  url: string;
  settings: ItemDownloadSettings;
  /** Playlists have no single track list, so the common language list is shown instead. */
  isPlaylist?: boolean;
  disabled?: boolean;
  onUpdateAudioTracks: (id: string, mode: AudioTrackMode, langs: string[]) => void;
}

type TrackLoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; tracks: AudioTrackInfo[] };

/** Matches the backend `[language^=xx]` filter: "en" also matches "en-US". */
function trackMatchesLanguage(trackLanguage: string, selected: string): boolean {
  return trackLanguage.toLowerCase().startsWith(selected.toLowerCase());
}

export function QueueItemAudioTrackButton({
  itemId,
  url,
  settings,
  isPlaylist,
  disabled,
  onUpdateAudioTracks,
}: QueueItemAudioTrackButtonProps) {
  const { t, i18n } = useTranslation('download');
  const [loadState, setLoadState] = useState<TrackLoadState>({ status: 'idle' });

  const isAudioOnly =
    settings.quality === 'audio' || ['mp3', 'm4a', 'opus'].includes(settings.format);
  const selectedLangs = settings.audioLangs ?? [];
  const storedMode = settings.audioTrackMode ?? 'original';
  const mode: AudioTrackMode = isAudioOnly && storedMode === 'multi' ? 'preferred' : storedMode;
  const isActive = isAudioTrackSelectionActive(mode, selectedLangs);

  const loadTracks = useCallback(async () => {
    setLoadState({ status: 'loading' });
    try {
      const { cookieSettings, proxySettings } = loadNetworkSettings();
      const result = await invoke<VideoInfoResponse>('get_video_info', {
        url,
        ...buildCookieProxyInvokeOptions(cookieSettings, proxySettings),
      });
      setLoadState({ status: 'loaded', tracks: result.audio_tracks ?? [] });
    } catch (error) {
      setLoadState({ status: 'error', message: localizeUnknownError(error) });
    }
  }, [url]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (open && !isPlaylist && (loadState.status === 'idle' || loadState.status === 'error')) {
        void loadTracks();
      }
    },
    [isPlaylist, loadState.status, loadTracks],
  );

  const tracks = loadState.status === 'loaded' ? loadState.tracks : [];
  // Without a real track list (playlist, or the lookup failed) offer the common languages.
  const useCommonLanguages = isPlaylist || loadState.status === 'error';

  const languages = useMemo<AudioTrackLanguageOption[]>(() => {
    if (useCommonLanguages) {
      return [
        ...COMMON_AUDIO_LANGUAGE_CODES,
        ...selectedLangs.filter((code) => !COMMON_AUDIO_LANGUAGE_CODES.includes(code)),
      ].map((code) => ({ code, label: getAudioLanguageName(code, i18n.language) }));
    }
    const options: AudioTrackLanguageOption[] = tracks.map((track) => ({
      code: track.language,
      label: track.label || getAudioLanguageName(track.language, i18n.language),
      isOriginal: track.is_original,
    }));
    // Keep selected languages visible even when this video doesn't have them.
    for (const lang of selectedLangs) {
      const available = tracks.some((track) => trackMatchesLanguage(track.language, lang));
      if (!available && !options.some((option) => option.code === lang)) {
        options.push({
          code: lang,
          label: `${getAudioLanguageName(lang, i18n.language)} · ${t('queue.audioTrack.unavailable')}`,
          unavailable: true,
        });
      }
    }
    return options;
  }, [useCommonLanguages, tracks, selectedLangs, i18n.language, t]);

  const handleModeChange = (nextMode: AudioTrackMode) => {
    onUpdateAudioTracks(itemId, nextMode, selectedLangs);
  };

  const handleToggleLanguage = (code: string) => {
    const nextLangs = toggleAudioLanguage(selectedLangs, code);
    // Picking a language while on "Original" switches to "Preferred" automatically.
    const nextMode: AudioTrackMode = mode === 'original' ? 'preferred' : mode;
    onUpdateAudioTracks(itemId, nextLangs.length > 0 ? nextMode : mode, nextLangs);
  };

  let languageStatus: ReactNode;
  let languageNotice: ReactNode;
  if (isPlaylist) {
    languageStatus = undefined;
  } else if (loadState.status === 'loading' || loadState.status === 'idle') {
    languageStatus = (
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        {t('queue.audioTrack.loading')}
      </div>
    );
  } else if (loadState.status === 'error') {
    languageNotice = (
      <div className="space-y-1.5">
        <p className="line-clamp-2 text-[11px] text-red-500/80" title={loadState.message}>
          {t('queue.audioTrack.error')}: {loadState.message}
        </p>
        <button
          type="button"
          onClick={() => void loadTracks()}
          className="inline-flex items-center gap-1 rounded-md border border-dashed border-muted-foreground/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-muted-foreground/50 hover:bg-muted/50 hover:text-foreground"
        >
          <RefreshCw className="h-3 w-3" />
          {t('queue.audioTrack.retry')}
        </button>
      </div>
    );
  } else if (tracks.length <= 1 && selectedLangs.length === 0) {
    languageStatus = (
      <p className="text-[11px] text-muted-foreground">{t('queue.audioTrack.single')}</p>
    );
  }

  const selectionText =
    selectedLangs.length === 0
      ? t('settings.audioTrackSelectLanguage')
      : mode === 'multi'
        ? t('settings.audioTrackTracks', { langs: formatAudioTrackSummary('multi', selectedLangs) })
        : t('settings.audioTrackPriority', {
            langs: formatAudioTrackSummary('preferred', selectedLangs),
          });

  return (
    <Popover onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          title={t('settings.audioTrack')}
          className={cn(
            'inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md border transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed',
            isActive
              ? 'border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20'
              : 'border-dashed border-muted-foreground/30 text-muted-foreground hover:border-muted-foreground/50 hover:text-foreground hover:bg-muted/50',
          )}
        >
          <Languages className="w-3 h-3" />
          {isActive ? formatAudioTrackSummary(mode, selectedLangs) : t('queue.audioTrack.button')}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start" side="bottom" sideOffset={6}>
        <AudioTrackPopoverContent
          title={t('settings.audioTrack')}
          modeLabel={t('settings.audioTrackMode')}
          mode={mode}
          modeOptions={[
            {
              value: 'original',
              label: t('settings.audioTrackOriginal'),
              title: t('settings.audioTrackOriginalDesc'),
            },
            {
              value: 'preferred',
              label: t('settings.audioTrackPreferred'),
              title: t('settings.audioTrackPreferredDesc'),
            },
            {
              value: 'multi',
              label: t('settings.audioTrackMulti'),
              title: isAudioOnly
                ? t('settings.audioTrackMultiAudioOnly')
                : t('settings.audioTrackMultiDesc'),
              disabled: isAudioOnly,
            },
          ]}
          onModeChange={handleModeChange}
          languageLabel={t('settings.audioTrackLanguages', { count: MAX_AUDIO_LANGS })}
          languages={languages}
          selectedLanguages={selectedLangs}
          onToggleLanguage={handleToggleLanguage}
          selectionText={selectionText}
          originalBadgeLabel={t('queue.audioTrack.originalBadge')}
          languageStatus={languageStatus}
          languageNotice={languageNotice}
          hint={
            mode === 'original'
              ? t('settings.audioTrackOriginalDesc')
              : t('settings.audioTrackHint')
          }
        />
      </PopoverContent>
    </Popover>
  );
}
