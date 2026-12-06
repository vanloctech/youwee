import { Subtitles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SubtitlePopoverContent } from '@/components/shared/SubtitlePopoverContent';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  COMMON_SUBTITLE_LANGUAGE_CODES,
  SUBTITLE_FORMAT_OPTIONS,
  SUBTITLE_MODE_OPTIONS,
} from '@/lib/subtitle-options';
import type { SubtitleFormat, SubtitleMode } from '@/lib/types';
import { cn } from '@/lib/utils';

interface SubtitleSettingsPopoverProps {
  mode: SubtitleMode;
  langs: string[];
  embed: boolean;
  format: SubtitleFormat;
  disabled?: boolean;
  /** Audio-only downloads have no video to carry subtitles. */
  isAudioOnly?: boolean;
  /** Short line under the settings, e.g. where else they apply. */
  note?: string;
  onModeChange: (mode: SubtitleMode) => void;
  onLangsChange: (langs: string[]) => void;
  onEmbedChange: (embed: boolean) => void;
  onFormatChange: (format: SubtitleFormat) => void;
}

/** Global CC (subtitle) setting shown in the quick settings bar. */
export function SubtitleSettingsPopover({
  mode,
  langs,
  embed,
  format,
  disabled,
  isAudioOnly,
  note,
  onModeChange,
  onLangsChange,
  onEmbedChange,
  onFormatChange,
}: SubtitleSettingsPopoverProps) {
  const { t } = useTranslation('download');

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled || isAudioOnly}
          title={
            isAudioOnly
              ? t('settings.subtitlesNotAvailable')
              : `${t('settings.subtitles')}: ${mode}`
          }
          className={cn(
            'h-9 px-2.5 rounded-md border text-xs flex items-center gap-1.5 transition-colors',
            isAudioOnly && 'opacity-50 cursor-not-allowed',
            mode !== 'off'
              ? 'bg-primary/10 border-primary/30 text-primary'
              : 'bg-card/50 border-border/50 text-muted-foreground hover:text-foreground',
          )}
        >
          <Subtitles className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">CC</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start" side="bottom" sideOffset={8}>
        <SubtitlePopoverContent
          title={t('settings.subtitles')}
          mode={{
            label: t('settings.subtitleMode'),
            value: mode,
            options: SUBTITLE_MODE_OPTIONS.map((opt) => ({
              value: opt.value,
              label: t(opt.labelKey),
              title: t(opt.descKey),
            })),
            onChange: onModeChange,
          }}
          showDetails={mode !== 'off'}
          languageLabel={mode === 'auto' ? t('settings.languagesAuto') : t('settings.languages')}
          languageCodes={[
            ...COMMON_SUBTITLE_LANGUAGE_CODES,
            // Keep languages picked from a video's own track list visible here too.
            ...langs.filter((code) => !COMMON_SUBTITLE_LANGUAGE_CODES.includes(code)),
          ]}
          selectedLanguages={langs}
          onToggleLanguage={(code) => {
            if (langs.includes(code)) {
              onLangsChange(langs.filter((lang) => lang !== code));
            } else {
              onLangsChange([...langs, code]);
            }
          }}
          getLanguageLabel={(code) => t(`languages.${code}`, { defaultValue: code })}
          emptyLanguageText={t('settings.selectLanguage')}
          selectedLanguagesText={t('settings.selectedLanguages', {
            langs: langs.join(', ').toUpperCase(),
          })}
          formatLabel={t('settings.format')}
          formatValue={format}
          formatOptions={SUBTITLE_FORMAT_OPTIONS}
          onFormatChange={onFormatChange}
          embed={{
            label: t('settings.embed'),
            valueLabel: t('settings.inVideo'),
            checked: embed,
            onChange: onEmbedChange,
          }}
        />
        {note && (
          <p className="border-t px-4 py-2 text-[11px] leading-relaxed text-muted-foreground">
            {note}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
