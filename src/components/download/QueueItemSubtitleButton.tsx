import { Check, Loader2, RefreshCw, Subtitles } from 'lucide-react';
import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getAudioLanguageName } from '@/lib/audio-tracks';
import { localizeUnknownError } from '@/lib/backend-error';
import { COMMON_SUBTITLE_LANGUAGE_CODES, SUBTITLE_MODE_OPTIONS } from '@/lib/subtitle-options';
import type { SubtitleMode, SubtitleTrackInfo, SubtitleTrackKind } from '@/lib/types';
import { cn } from '@/lib/utils';
import { loadVideoTrackInfo } from '@/lib/video-track-info';

interface QueueItemSubtitleButtonProps {
  itemId: string;
  url: string;
  mode: SubtitleMode;
  langs: string[];
  /** Playlists have no single track list, so the common language list is shown instead. */
  isPlaylist?: boolean;
  disabled?: boolean;
  onUpdateSubtitles: (id: string, mode: SubtitleMode, langs: string[]) => void;
}

type TrackLoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; tracks: SubtitleTrackInfo[] };

interface LanguageChip {
  code: string;
  label: string;
  kind?: SubtitleTrackKind;
  unavailable?: boolean;
}

export function QueueItemSubtitleButton({
  itemId,
  url,
  mode,
  langs,
  isPlaylist,
  disabled,
  onUpdateSubtitles,
}: QueueItemSubtitleButtonProps) {
  const { t, i18n } = useTranslation('download');
  const [loadState, setLoadState] = useState<TrackLoadState>({ status: 'idle' });
  const [showTranslated, setShowTranslated] = useState(false);

  const loadTracks = useCallback(async () => {
    setLoadState({ status: 'loading' });
    try {
      const result = await loadVideoTrackInfo(url);
      setLoadState({ status: 'loaded', tracks: result.subtitle_tracks ?? [] });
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
  const hasNoTracks = loadState.status === 'loaded' && tracks.length === 0;
  // Without the video's own list (playlist, failed lookup, no subtitles) offer common languages.
  const useCommonLanguages = isPlaylist || loadState.status === 'error' || hasNoTracks;
  const translatedCount = tracks.filter((track) => track.kind === 'translated').length;

  const languageName = useCallback(
    (code: string, name?: string | null) => name || getAudioLanguageName(code, i18n.language),
    [i18n.language],
  );

  const chips = useMemo<LanguageChip[]>(() => {
    let options: LanguageChip[];
    if (useCommonLanguages) {
      options = COMMON_SUBTITLE_LANGUAGE_CODES.map((code) => ({
        code,
        label: languageName(code),
      }));
    } else {
      options = tracks
        .filter(
          (track) =>
            track.kind === 'manual' ||
            (mode === 'auto' && (track.kind === 'auto' || showTranslated)),
        )
        .map((track) => ({
          code: track.language,
          label: languageName(track.language, track.name),
          kind: track.kind,
        }));
    }
    // Keep every selected language visible, flagging ones this video doesn't have.
    for (const code of langs) {
      if (options.some((option) => option.code === code)) continue;
      const track = tracks.find((item) => item.language === code);
      options.push({
        code,
        label: track
          ? languageName(code, track.name)
          : `${languageName(code)} · ${t('queue.subtitleTrack.unavailable')}`,
        kind: track?.kind,
        unavailable: !useCommonLanguages && !track,
      });
    }
    return options;
  }, [useCommonLanguages, tracks, mode, showTranslated, langs, languageName, t]);

  const handleModeChange = (nextMode: SubtitleMode) => {
    onUpdateSubtitles(itemId, nextMode, langs);
  };

  const handleToggleLanguage = (code: string) => {
    const nextLangs = langs.includes(code)
      ? langs.filter((lang) => lang !== code)
      : [...langs, code];
    onUpdateSubtitles(itemId, mode, nextLangs);
  };

  const isActive = mode !== 'off';
  const buttonLabel = isActive
    ? langs.length > 0
      ? langs.map((lang) => lang.toUpperCase()).join(', ')
      : t('settings.subtitleAuto')
    : t('queue.subtitleTrack.button');

  let languageStatus: ReactNode = null;
  let languageNotice: ReactNode = null;
  if (!isPlaylist && (loadState.status === 'idle' || loadState.status === 'loading')) {
    languageStatus = (
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        {t('queue.subtitleTrack.loading')}
      </div>
    );
  } else if (loadState.status === 'error') {
    languageNotice = (
      <div className="space-y-1.5">
        <p className="line-clamp-2 text-[11px] text-red-500/80" title={loadState.message}>
          {t('queue.subtitleTrack.error')}: {loadState.message}
        </p>
        <button
          type="button"
          onClick={() => void loadTracks()}
          className="inline-flex items-center gap-1 rounded-md border border-dashed border-muted-foreground/30 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-muted-foreground/50 hover:bg-muted/50 hover:text-foreground"
        >
          <RefreshCw className="h-3 w-3" />
          {t('queue.subtitleTrack.retry')}
        </button>
      </div>
    );
  } else if (hasNoTracks) {
    languageNotice = (
      <p className="text-[11px] text-muted-foreground">{t('queue.subtitleTrack.none')}</p>
    );
  } else if (!useCommonLanguages && mode === 'manual' && chips.length === 0) {
    languageNotice = (
      <p className="text-[11px] text-muted-foreground">{t('queue.subtitleTrack.onlyAuto')}</p>
    );
  }

  const selectionText =
    langs.length > 0
      ? t('settings.selectedLanguages', { langs: langs.join(', ') })
      : mode === 'auto'
        ? t('queue.subtitleTrack.allLanguages')
        : t('settings.selectLanguage');

  return (
    <Popover onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          title={t('settings.subtitles')}
          className={cn(
            'inline-flex max-w-[180px] items-center gap-1 text-[11px] px-2 py-0.5 rounded-md border transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed',
            isActive
              ? 'border-teal-500/40 bg-teal-500/10 text-teal-600 dark:text-teal-400 hover:bg-teal-500/20'
              : 'border-dashed border-muted-foreground/30 text-muted-foreground hover:border-muted-foreground/50 hover:text-foreground hover:bg-muted/50',
          )}
        >
          <Subtitles className="w-3 h-3 flex-shrink-0" />
          <span className="truncate">{buttonLabel}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-80 max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-0"
        align="start"
        side="bottom"
        sideOffset={6}
        collisionPadding={8}
      >
        <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-3">
          <Subtitles className="h-4 w-4 text-primary" />
          <h4 className="text-sm font-medium">{t('settings.subtitles')}</h4>
        </div>

        <div className="space-y-4 p-4">
          <div className="space-y-2">
            <Label className="text-[11px] text-muted-foreground">
              {t('settings.subtitleMode')}
            </Label>
            <div className="grid grid-cols-3 gap-1.5">
              {SUBTITLE_MODE_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  onClick={() => handleModeChange(option.value)}
                  className={cn(
                    'h-8 rounded-md px-2 text-xs font-medium transition-colors',
                    mode === option.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                  title={t(option.descKey)}
                >
                  {t(option.labelKey)}
                </button>
              ))}
            </div>
          </div>

          {isActive ? (
            <div className="space-y-2">
              <Label className="text-[11px] text-muted-foreground">
                {mode === 'auto' ? t('settings.languagesAuto') : t('settings.languages')}
              </Label>
              {languageNotice}
              {languageStatus ?? (
                <>
                  <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
                    {chips.map((chip) => {
                      const isSelected = langs.includes(chip.code);
                      return (
                        <button
                          type="button"
                          key={chip.code}
                          onClick={() => handleToggleLanguage(chip.code)}
                          className={cn(
                            'flex h-7 items-center gap-1 rounded border px-2 text-[11px] font-medium transition-colors',
                            isSelected
                              ? 'border-primary/30 bg-primary/10 text-primary'
                              : 'border-transparent bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
                            chip.unavailable && 'line-through opacity-60',
                          )}
                          title={chip.label}
                        >
                          {isSelected ? <Check className="h-3 w-3" /> : null}
                          {chip.code}
                          {chip.kind === 'auto' || chip.kind === 'translated' ? (
                            <span className="rounded bg-amber-500/10 px-1 text-[9px] text-amber-600 dark:text-amber-400">
                              {chip.kind === 'auto'
                                ? t('queue.subtitleTrack.autoBadge')
                                : t('queue.subtitleTrack.translatedBadge')}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                  {!useCommonLanguages && mode === 'auto' && translatedCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowTranslated((value) => !value)}
                      className="text-[11px] font-medium text-primary hover:underline"
                    >
                      {showTranslated
                        ? t('queue.subtitleTrack.hideTranslated')
                        : t('queue.subtitleTrack.showTranslated', { count: translatedCount })}
                    </button>
                  ) : null}
                  <p className="text-[10px] text-muted-foreground">{selectionText}</p>
                </>
              )}
            </div>
          ) : null}

          <div className="text-[10px] leading-relaxed text-muted-foreground">
            {t('queue.subtitleTrack.hint')}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
