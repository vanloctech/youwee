import { Languages } from 'lucide-react';
import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { formatAudioLanguageCode } from '@/lib/audio-tracks';
import type { AudioTrackMode } from '@/lib/types';
import { cn } from '@/lib/utils';

export interface AudioTrackModeOption {
  value: AudioTrackMode;
  label: string;
  title?: string;
  disabled?: boolean;
}

export interface AudioTrackLanguageOption {
  code: string;
  label: string;
  isOriginal?: boolean;
  unavailable?: boolean;
}

interface AudioTrackPopoverContentProps {
  title: string;
  modeLabel: string;
  mode: AudioTrackMode;
  modeOptions: AudioTrackModeOption[];
  onModeChange: (mode: AudioTrackMode) => void;
  languageLabel: string;
  languages: AudioTrackLanguageOption[];
  selectedLanguages: string[];
  onToggleLanguage: (code: string) => void;
  /** Text under the language chips (selection summary or empty-state hint). */
  selectionText: string;
  originalBadgeLabel?: string;
  /** Replaces the language list, e.g. while loading a video's audio tracks. */
  languageStatus?: ReactNode;
  /** Shown above the language list, e.g. a failed track lookup with a retry button. */
  languageNotice?: ReactNode;
  hint?: ReactNode;
  footer?: ReactNode;
}

export function AudioTrackPopoverContent({
  title,
  modeLabel,
  mode,
  modeOptions,
  onModeChange,
  languageLabel,
  languages,
  selectedLanguages,
  onToggleLanguage,
  selectionText,
  originalBadgeLabel,
  languageStatus,
  languageNotice,
  hint,
  footer,
}: AudioTrackPopoverContentProps) {
  const showDetails = mode !== 'original';

  return (
    <>
      <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-3">
        <Languages className="h-4 w-4 text-primary" />
        <h4 className="text-sm font-medium">{title}</h4>
      </div>

      <div className="space-y-4 p-4">
        <div className="space-y-2">
          <Label className="text-[11px] text-muted-foreground">{modeLabel}</Label>
          <div className="grid grid-cols-3 gap-1.5">
            {modeOptions.map((option) => (
              <button
                type="button"
                key={option.value}
                onClick={() => onModeChange(option.value)}
                disabled={option.disabled}
                className={cn(
                  'h-8 rounded-md px-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                  mode === option.value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
                title={option.title}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {showDetails ? (
          <div className="space-y-2">
            <Label className="text-[11px] text-muted-foreground">{languageLabel}</Label>
            {languageNotice}
            {languageStatus ?? (
              <>
                <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                  {languages.map((language) => {
                    const order = selectedLanguages.indexOf(language.code);
                    const isSelected = order >= 0;
                    return (
                      <button
                        type="button"
                        key={language.code}
                        onClick={() => onToggleLanguage(language.code)}
                        className={cn(
                          'flex h-7 items-center gap-1 rounded border px-2 text-[11px] font-medium transition-colors',
                          isSelected
                            ? 'border-primary/30 bg-primary/10 text-primary'
                            : 'border-transparent bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
                          language.unavailable && 'line-through opacity-60',
                        )}
                        title={language.label}
                      >
                        {isSelected ? (
                          <span className="flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[9px] leading-none text-primary-foreground">
                            {order + 1}
                          </span>
                        ) : null}
                        {formatAudioLanguageCode(language.code)}
                        {language.isOriginal && originalBadgeLabel ? (
                          <span className="rounded bg-emerald-500/10 px-1 text-[9px] text-emerald-600 dark:text-emerald-400">
                            {originalBadgeLabel}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-muted-foreground">{selectionText}</p>
              </>
            )}
          </div>
        ) : null}

        {hint ? (
          <div className="text-[10px] leading-relaxed text-muted-foreground">{hint}</div>
        ) : null}

        {footer}
      </div>
    </>
  );
}
