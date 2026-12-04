import {
  CircleSlash,
  FileVideo,
  FolderOpen,
  HardDrive,
  Info,
  Languages,
  ListVideo,
  Music,
  Radio,
  Settings2,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SubtitleSettingsPopover } from '@/components/download/SubtitleSettingsPopover';
import { FFmpegRequiredDialog } from '@/components/FFmpegRequiredDialog';
import { AudioTrackPopoverContent } from '@/components/shared/AudioTrackPopoverContent';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  COMMON_AUDIO_LANGUAGE_CODES,
  formatAudioTrackSummary,
  getAudioLanguageName,
  isAudioTrackSelectionActive,
  toggleAudioLanguage,
} from '@/lib/audio-tracks';
import { MAX_AUDIO_LANGS } from '@/lib/download-settings';
import type {
  AudioBitrate,
  AudioTrackMode,
  DownloadSettings,
  Format,
  PreferredFps,
  Quality,
  SubtitleFormat,
  SubtitleMode,
  VideoCodec,
} from '@/lib/types';
import { cn } from '@/lib/utils';

// Qualities that require FFmpeg for video+audio merging
const FFMPEG_REQUIRED_QUALITIES: Quality[] = ['best', '8k', '4k', '2k'];

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  } else if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
  } else if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${bytes} B`;
}

const videoQualityKeys: { value: Quality; labelKey: string; shortLabelKey: string }[] = [
  { value: 'best', labelKey: 'quality.best', shortLabelKey: 'quality.bestShort' },
  { value: '8k', labelKey: 'quality.8k', shortLabelKey: 'quality.8kShort' },
  { value: '4k', labelKey: 'quality.4k', shortLabelKey: 'quality.4kShort' },
  { value: '2k', labelKey: 'quality.2k', shortLabelKey: 'quality.2kShort' },
  { value: '1080', labelKey: 'quality.1080', shortLabelKey: 'quality.1080Short' },
  { value: '720', labelKey: 'quality.720', shortLabelKey: 'quality.720Short' },
  { value: '480', labelKey: 'quality.480', shortLabelKey: 'quality.480Short' },
  { value: '360', labelKey: 'quality.360', shortLabelKey: 'quality.360Short' },
];

const videoFormatOptions: { value: Format; label: string }[] = [
  { value: 'mp4', label: 'MP4' },
  { value: 'mkv', label: 'MKV' },
  { value: 'webm', label: 'WebM' },
];

const audioFormatOptions: { value: Format; label: string }[] = [
  { value: 'mp3', label: 'MP3' },
  { value: 'm4a', label: 'M4A' },
  { value: 'opus', label: 'Opus' },
];

interface SettingsPanelProps {
  settings: DownloadSettings;
  disabled?: boolean;
  totalFileSize?: number;
  ffmpegInstalled?: boolean;
  onQualityChange: (quality: Quality) => void;
  onFormatChange: (format: Format) => void;
  onVideoCodecChange: (codec: VideoCodec) => void;
  onPreferredFpsChange: (fps: PreferredFps) => void;
  onAudioBitrateChange: (bitrate: AudioBitrate) => void;
  onConcurrentChange: (concurrent: number) => void;
  onPlaylistLimitChange: (limit: number) => void;
  onPlaylistToggle: () => void;
  onSelectFolder: () => void;
  // Subtitle callbacks
  onSubtitleModeChange: (mode: SubtitleMode) => void;
  onSubtitleLangsChange: (langs: string[]) => void;
  onSubtitleEmbedChange: (embed: boolean) => void;
  onSubtitleFormatChange: (format: SubtitleFormat) => void;
  // Audio track callbacks
  onAudioTrackModeChange: (mode: AudioTrackMode) => void;
  onAudioLangsChange: (langs: string[]) => void;
  // Live stream callback
  onLiveFromStartChange: (enabled: boolean) => void;
  onSkipLiveChange: (enabled: boolean) => void;
  // Navigation callback for FFmpeg dialog
  onGoToSettings?: () => void;
}

export function SettingsPanel({
  settings,
  disabled,
  totalFileSize,
  ffmpegInstalled = true,
  onQualityChange,
  onFormatChange,
  onVideoCodecChange,
  onPreferredFpsChange,
  onAudioBitrateChange,
  onConcurrentChange,
  onPlaylistLimitChange,
  onPlaylistToggle,
  onSelectFolder,
  onSubtitleModeChange,
  onSubtitleLangsChange,
  onSubtitleEmbedChange,
  onSubtitleFormatChange,
  onAudioTrackModeChange,
  onAudioLangsChange,
  onLiveFromStartChange,
  onSkipLiveChange,
  onGoToSettings,
}: SettingsPanelProps) {
  const { t, i18n } = useTranslation('download');
  const toast = useToast();
  const [showFfmpegDialog, setShowFfmpegDialog] = useState(false);
  const [pendingQuality, setPendingQuality] = useState<Quality | null>(null);
  const webmCodecToastId = 'download-webm-codec-adjusted';

  const isAudioOnly =
    settings.quality === 'audio' || ['mp3', 'm4a', 'opus'].includes(settings.format);
  const formatOptions = isAudioOnly ? audioFormatOptions : videoFormatOptions;
  const currentVideoQuality = isAudioOnly ? '1080' : settings.quality;

  const fileSizeDisplay = totalFileSize && totalFileSize > 0 ? formatFileSize(totalFileSize) : '';

  const showWebmCodecToast = () => {
    toast.warning({
      id: webmCodecToastId,
      title: t('settings.codecAdjusted'),
      message: t('settings.webmCodecNotice'),
      durationMs: 4500,
    });
  };

  const handleModeChange = (mode: 'video' | 'audio') => {
    if (mode === 'audio') {
      onQualityChange('audio');
      if (!['mp3', 'm4a', 'opus'].includes(settings.format)) {
        onFormatChange('mp3');
      }
    } else {
      // Switch to video mode with last quality or default to 1080p
      if (settings.quality === 'audio') {
        onQualityChange('1080');
      }
      if (['mp3', 'm4a', 'opus'].includes(settings.format)) {
        onFormatChange('mp4');
      }
    }
  };

  const handleVideoQualityChange = (quality: Quality) => {
    // Check if FFmpeg is required but not installed
    if (FFMPEG_REQUIRED_QUALITIES.includes(quality) && !ffmpegInstalled) {
      setPendingQuality(quality);
      setShowFfmpegDialog(true);
      return;
    }
    onQualityChange(quality);
  };

  const handleFormatChange = (format: Format) => {
    onFormatChange(format);
    if (format === 'webm' && settings.videoCodec === 'h264') {
      onVideoCodecChange('auto');
      showWebmCodecToast();
    } else if (format !== 'webm') {
      toast.dismiss(webmCodecToastId);
    }
  };

  const handleVideoCodecChange = (codec: VideoCodec) => {
    if (settings.format === 'webm' && codec === 'h264') {
      onVideoCodecChange('auto');
      showWebmCodecToast();
      return;
    }

    onVideoCodecChange(codec);
    toast.dismiss(webmCodecToastId);
  };

  const applyQualityChange = (quality: Quality) => {
    onQualityChange(quality);
    if (quality === 'audio' && !['mp3', 'm4a', 'opus'].includes(settings.format)) {
      onFormatChange('mp3');
    }
    if (quality !== 'audio' && ['mp3', 'm4a', 'opus'].includes(settings.format)) {
      onFormatChange('mp4');
    }
  };

  const handleFfmpegDialogDismiss = () => {
    setShowFfmpegDialog(false);
    setPendingQuality(null);
  };

  const handleFfmpegDialogContinue = () => {
    setShowFfmpegDialog(false);
    if (pendingQuality) {
      applyQualityChange(pendingQuality);
    }
    setPendingQuality(null);
  };

  // Multi-track needs a video container; audio-only downloads keep a single track.
  const effectiveAudioTrackMode: AudioTrackMode =
    isAudioOnly && settings.audioTrackMode === 'multi' ? 'preferred' : settings.audioTrackMode;
  const audioTrackActive = isAudioTrackSelectionActive(
    effectiveAudioTrackMode,
    settings.audioLangs,
  );
  const audioLanguageCodes = [
    ...COMMON_AUDIO_LANGUAGE_CODES,
    ...settings.audioLangs.filter((code) => !COMMON_AUDIO_LANGUAGE_CODES.includes(code)),
  ];

  const outputFolderName = settings.outputPath
    ? settings.outputPath.split('/').pop() || settings.outputPath
    : 'Downloads';

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {/* Download Mode Toggle - Video/Audio */}
        <div className="flex items-center p-0.5 rounded-lg bg-muted/50 border border-border/50">
          <button
            type="button"
            onClick={() => handleModeChange('video')}
            disabled={disabled}
            className={cn(
              'h-8 px-3 rounded-md text-xs font-medium transition-all flex items-center gap-1.5',
              !isAudioOnly
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <FileVideo className="w-3.5 h-3.5" />
            {t('settings.video')}
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('audio')}
            disabled={disabled}
            className={cn(
              'h-8 px-3 rounded-md text-xs font-medium transition-all flex items-center gap-1.5',
              isAudioOnly
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Music className="w-3.5 h-3.5" />
            {t('settings.audio')}
          </button>
        </div>

        {/* Quality Select - Only for Video mode */}
        {!isAudioOnly && (
          <Select
            value={currentVideoQuality}
            onValueChange={handleVideoQualityChange}
            disabled={disabled}
          >
            <SelectTrigger
              className="w-[85px] h-9 text-xs bg-card/50 border-border/50"
              title={t('settings.videoQuality')}
            >
              <SelectValue>
                {t(
                  videoQualityKeys.find((q) => q.value === currentVideoQuality)?.shortLabelKey ||
                    'quality.bestShort',
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="min-w-[180px]">
              {videoQualityKeys.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {t(opt.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Format Select */}
        <Select value={settings.format} onValueChange={handleFormatChange} disabled={disabled}>
          <SelectTrigger
            className="w-[75px] h-9 text-xs bg-card/50 border-border/50"
            title={t('settings.outputFormat')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {formatOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="text-xs">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Playlist Toggle */}
        <button
          type="button"
          onClick={onPlaylistToggle}
          disabled={disabled}
          title={settings.downloadPlaylist ? t('settings.playlistOn') : t('settings.playlistOff')}
          className={cn(
            'h-9 px-2.5 rounded-md border text-xs flex items-center gap-1.5 transition-colors',
            settings.downloadPlaylist
              ? 'bg-primary/10 border-primary/30 text-primary'
              : 'bg-card/50 border-border/50 text-muted-foreground hover:text-foreground',
          )}
        >
          <ListVideo className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">{t('settings.playlist')}</span>
        </button>

        {/* Subtitle Settings Popover */}
        <SubtitleSettingsPopover
          mode={settings.subtitleMode}
          langs={settings.subtitleLangs}
          embed={settings.subtitleEmbed}
          format={settings.subtitleFormat}
          disabled={disabled}
          isAudioOnly={isAudioOnly}
          onModeChange={onSubtitleModeChange}
          onLangsChange={onSubtitleLangsChange}
          onEmbedChange={onSubtitleEmbedChange}
          onFormatChange={onSubtitleFormatChange}
        />

        {/* Audio Track Language Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={disabled}
              title={
                audioTrackActive
                  ? `${t('settings.audioTrack')}: ${formatAudioTrackSummary(effectiveAudioTrackMode, settings.audioLangs)}`
                  : `${t('settings.audioTrack')}: ${t('settings.audioTrackOriginal')}`
              }
              className={cn(
                'h-9 px-2.5 rounded-md border text-xs flex items-center gap-1.5 transition-colors',
                audioTrackActive
                  ? 'bg-primary/10 border-primary/30 text-primary'
                  : 'bg-card/50 border-border/50 text-muted-foreground hover:text-foreground',
              )}
            >
              <Languages className="w-3.5 h-3.5" />
              <span className="hidden xs:inline max-w-[90px] truncate">
                {audioTrackActive
                  ? formatAudioTrackSummary(effectiveAudioTrackMode, settings.audioLangs)
                  : t('settings.audioTrackShort')}
              </span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0" align="start" side="bottom" sideOffset={8}>
            <AudioTrackPopoverContent
              title={t('settings.audioTrack')}
              modeLabel={t('settings.audioTrackMode')}
              mode={effectiveAudioTrackMode}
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
              onModeChange={onAudioTrackModeChange}
              languageLabel={t('settings.audioTrackLanguages', { count: MAX_AUDIO_LANGS })}
              languages={audioLanguageCodes.map((code) => ({
                code,
                label: getAudioLanguageName(code, i18n.language),
              }))}
              selectedLanguages={settings.audioLangs}
              onToggleLanguage={(code) =>
                onAudioLangsChange(toggleAudioLanguage(settings.audioLangs, code))
              }
              selectionText={
                settings.audioLangs.length === 0
                  ? t('settings.audioTrackSelectLanguage')
                  : effectiveAudioTrackMode === 'multi'
                    ? t('settings.audioTrackTracks', {
                        langs: formatAudioTrackSummary('multi', settings.audioLangs),
                      })
                    : t('settings.audioTrackPriority', {
                        langs: formatAudioTrackSummary('preferred', settings.audioLangs),
                      })
              }
              hint={
                effectiveAudioTrackMode === 'original'
                  ? t('settings.audioTrackOriginalDesc')
                  : effectiveAudioTrackMode === 'multi'
                    ? `${t('settings.audioTrackMultiDesc')} ${t('settings.audioTrackHint')}`
                    : `${t('settings.audioTrackPreferredDesc')} ${t('settings.audioTrackHint')}`
              }
            />
          </PopoverContent>
        </Popover>

        {/* Advanced Settings Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-9 px-2.5 gap-1.5"
              disabled={disabled}
              title={t('settings.advanced')}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-xs">{t('settings.more')}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0" align="end" side="bottom" sideOffset={8}>
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/30">
              <h4 className="text-xs font-medium">{t('settings.advanced')}</h4>
              {fileSizeDisplay && (
                <Badge variant="secondary" className="text-[10px] gap-1 h-5">
                  <HardDrive className="w-3 h-3" />
                  {fileSizeDisplay}
                </Badge>
              )}
            </div>

            {/* Content - Compact Layout with Scroll */}
            <div className="p-3 space-y-3 max-h-[50vh] overflow-y-auto">
              {/* Row 1: Codec & Bitrate */}
              <div className="grid grid-cols-2 gap-2">
                {/* Video Codec */}
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">
                    {isAudioOnly ? t('settings.audioCodec') : t('settings.videoCodec')}
                  </Label>
                  <Select
                    value={settings.videoCodec}
                    onValueChange={(codec) => handleVideoCodecChange(codec as VideoCodec)}
                    disabled={disabled || isAudioOnly}
                  >
                    <SelectTrigger className="h-7 text-xs">
                      <SelectValue placeholder="Auto" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        value="h264"
                        className="text-xs"
                        disabled={settings.format === 'webm'}
                      >
                        H.264
                      </SelectItem>
                      <SelectItem value="vp9" className="text-xs">
                        VP9
                      </SelectItem>
                      <SelectItem value="av1" className="text-xs">
                        AV1
                      </SelectItem>
                      <SelectItem value="auto" className="text-xs">
                        Auto
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Audio Bitrate */}
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">
                    {t('settings.audioQuality')}
                  </Label>
                  <Select
                    value={settings.audioBitrate}
                    onValueChange={onAudioBitrateChange}
                    disabled={disabled}
                  >
                    <SelectTrigger className="h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto" className="text-xs">
                        {t('settings.bestAudio')}
                      </SelectItem>
                      <SelectItem value="128" className="text-xs">
                        {t('settings.standardAudio')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Row 2: Concurrent & Playlist Limit */}
              <div className="grid grid-cols-2 gap-2">
                {/* Concurrent Downloads */}
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">
                    {t('settings.parallelDownloads')}
                  </Label>
                  <Select
                    value={String(settings.concurrentDownloads || 1)}
                    onValueChange={(v) => onConcurrentChange(Number(v))}
                    disabled={disabled}
                  >
                    <SelectTrigger className="h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <SelectItem key={n} value={String(n)} className="text-xs">
                          {t('settings.atATime', { count: n })}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Playlist Limit */}
                <div className="space-y-1">
                  <Label className="text-[10px] text-muted-foreground">
                    {t('settings.playlistLimit')}
                  </Label>
                  <Select
                    value={String(settings.playlistLimit || 0)}
                    onValueChange={(v) => onPlaylistLimitChange(Number(v))}
                    disabled={disabled || !settings.downloadPlaylist}
                  >
                    <SelectTrigger
                      className={cn('h-7 text-xs', !settings.downloadPlaylist && 'opacity-50')}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0" className="text-xs">
                        {t('settings.unlimited')}
                      </SelectItem>
                      <SelectItem value="5" className="text-xs">
                        {t('settings.videos', { count: 5 })}
                      </SelectItem>
                      <SelectItem value="10" className="text-xs">
                        {t('settings.videos', { count: 10 })}
                      </SelectItem>
                      <SelectItem value="20" className="text-xs">
                        {t('settings.videos', { count: 20 })}
                      </SelectItem>
                      <SelectItem value="50" className="text-xs">
                        {t('settings.videos', { count: 50 })}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Toggles Section - Compact */}
              <div className="space-y-2">
                {/* Playlist Toggle */}
                <div className="flex items-center justify-between py-1.5 px-2.5 rounded-md bg-muted/50">
                  <div className="flex items-center gap-2">
                    <ListVideo className="w-3.5 h-3.5 text-primary" />
                    <span className="text-[11px] font-medium">
                      {t('settings.downloadFullPlaylist')}
                    </span>
                  </div>
                  <Switch
                    checked={settings.downloadPlaylist}
                    onCheckedChange={onPlaylistToggle}
                    disabled={disabled}
                    className="scale-90"
                  />
                </div>

                {/* Live Stream Toggle */}
                <div className="flex items-center justify-between py-1.5 px-2.5 rounded-md bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Radio className="w-3.5 h-3.5 text-red-500" />
                    <span className="text-[11px] font-medium">{t('settings.liveFromStart')}</span>
                  </div>
                  <Switch
                    checked={settings.liveFromStart}
                    onCheckedChange={onLiveFromStartChange}
                    disabled={disabled}
                    className="scale-90"
                  />
                </div>

                {/* Skip Live Toggle */}
                <div
                  className="flex items-center justify-between py-1.5 px-2.5 rounded-md bg-muted/50"
                  title={t('settings.skipLiveDesc')}
                >
                  <div className="flex items-center gap-2">
                    <CircleSlash className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-[11px] font-medium">{t('settings.skipLive')}</span>
                  </div>
                  <Switch
                    checked={settings.skipLive}
                    onCheckedChange={onSkipLiveChange}
                    disabled={disabled}
                    className="scale-90"
                  />
                </div>

                {/* Preferred FPS */}
                <div className="rounded-md bg-muted/50 px-2.5 py-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-medium">
                          {t('settings.preferredFps')}
                        </span>
                        <TooltipProvider delayDuration={150}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                aria-label={t('settings.preferredFpsHint')}
                                className="inline-flex text-muted-foreground hover:text-foreground"
                              >
                                <Info className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-56">
                              {t('settings.preferredFpsHint')}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </div>
                    <Select
                      value={settings.preferredFps}
                      onValueChange={(value) => onPreferredFpsChange(value as PreferredFps)}
                      disabled={disabled || isAudioOnly}
                    >
                      <SelectTrigger className="h-7 w-24 shrink-0 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="original" className="text-xs">
                          {t('settings.preferredFpsOriginal')}
                        </SelectItem>
                        <SelectItem value="30" className="text-xs">
                          {t('settings.preferredFps30')}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Output Folder */}
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">{t('settings.saveTo')}</Label>
                <button
                  type="button"
                  onClick={onSelectFolder}
                  disabled={disabled}
                  className="w-full h-7 px-2.5 rounded-md border bg-background text-[11px] flex items-center gap-2 text-left hover:bg-muted/50 transition-colors"
                >
                  <FolderOpen className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                  <span className="truncate flex-1 text-muted-foreground">
                    {settings.outputPath || t('settings.selectFolder')}
                  </span>
                </button>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Output Folder Button - Quick Access */}
        <button
          type="button"
          onClick={onSelectFolder}
          disabled={disabled}
          className="h-9 px-2.5 rounded-md border bg-card/50 border-border/50 text-xs flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors max-w-[140px]"
          title={
            settings.outputPath
              ? t('settings.outputFolder', { path: settings.outputPath })
              : t('settings.outputFolder', { path: t('settings.notSelected') })
          }
        >
          <FolderOpen className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate hidden xs:inline">{outputFolderName}</span>
        </button>

        {/* File Size Badge */}
        {fileSizeDisplay && (
          <Badge
            variant="outline"
            className="h-9 px-2.5 text-xs gap-1.5 hidden sm:flex"
            title={t('settings.totalFileSize')}
          >
            <HardDrive className="w-3.5 h-3.5" />
            {fileSizeDisplay}
          </Badge>
        )}
      </div>

      {/* FFmpeg Required Dialog */}
      {showFfmpegDialog && pendingQuality && (
        <FFmpegRequiredDialog
          quality={pendingQuality}
          onDismiss={handleFfmpegDialogDismiss}
          onContinue={handleFfmpegDialogContinue}
          onGoToSettings={onGoToSettings}
        />
      )}
    </>
  );
}
