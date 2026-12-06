import { ArrowUpCircle, Check, ExternalLink, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { DEPENDENCY_NAMES, useUpdateAllDependencies } from '@/hooks/useUpdateAllDependencies';
import { cn } from '@/lib/utils';

interface DependencyUpdatesButtonProps {
  isCollapsed: boolean;
  onOpenDependencies?: () => void;
}

/** Sidebar entry that appears only when dependency updates are available. */
export function DependencyUpdatesButton({
  isCollapsed,
  onOpenDependencies,
}: DependencyUpdatesButtonProps) {
  const { t } = useTranslation('common');
  const [open, setOpen] = useState(false);
  const { availableUpdates, isUpdatingAll, updatingDependency, isDownloadRunning, runUpdateAll } =
    useUpdateAllDependencies({ onOpenDependencies });

  const count = availableUpdates.length;
  if (count === 0 && !isUpdatingAll) return null;

  const label = t('dependencyUpdates.available', { count });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={label}
              className={cn(
                'group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl',
                'transition-all duration-200 ease-out',
                'text-muted-foreground hover:text-foreground',
                'hover:bg-white/[0.08] dark:hover:bg-white/[0.05]',
                open && 'bg-white/[0.08] dark:bg-white/[0.05] text-foreground',
              )}
            >
              <span className="relative flex-shrink-0 transition-transform duration-200 group-hover:scale-110">
                {isUpdatingAll ? (
                  <Loader2 className="w-5 h-5 text-primary animate-spin" />
                ) : (
                  <ArrowUpCircle className="w-5 h-5 text-primary" />
                )}
                {count > 0 &&
                  (isCollapsed ? (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-primary ring-2 ring-background" />
                  ) : null)}
              </span>
              <span
                className={cn(
                  'flex-1 flex items-center justify-between gap-2 text-sm font-medium whitespace-nowrap transition-all duration-300',
                  isCollapsed ? 'opacity-0 w-0' : 'opacity-100',
                )}
              >
                {t('dependencyUpdates.short')}
                {count > 0 && !isCollapsed && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] leading-5 text-center tabular-nums">
                    {count}
                  </span>
                )}
              </span>
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        {isCollapsed && !open && (
          <TooltipContent side="right" className="font-medium">
            {label}
          </TooltipContent>
        )}
      </Tooltip>

      <PopoverContent side="right" align="end" sideOffset={12} className="w-80 p-0">
        <div className="px-4 pt-3.5 pb-2">
          <p className="text-sm font-semibold">{t('dependencyUpdates.title')}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
        </div>

        <ul className="px-2 pb-2 space-y-0.5">
          {availableUpdates.map((update) => {
            const isCurrent = updatingDependency === update.id;
            return (
              <li
                key={update.id}
                className="flex items-center justify-between gap-3 px-2 py-1.5 rounded-md text-sm"
              >
                <span className="font-medium">{DEPENDENCY_NAMES[update.id]}</span>
                <span className="flex items-center gap-1.5 min-w-0 text-xs font-mono text-muted-foreground">
                  <span className="truncate max-w-[90px]" title={update.currentVersion ?? ''}>
                    {update.currentVersion ?? '?'}
                  </span>
                  <span aria-hidden="true">→</span>
                  <span
                    className="truncate max-w-[90px] text-primary"
                    title={update.latestVersion ?? ''}
                  >
                    {update.latestVersion ?? '?'}
                  </span>
                  {isCurrent && <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />}
                </span>
              </li>
            );
          })}
          {availableUpdates.length === 0 && (
            <li className="flex items-center gap-2 px-2 py-1.5 text-sm text-emerald-500">
              <Check className="w-4 h-4" />
              {t('dependencyUpdates.upToDate')}
            </li>
          )}
        </ul>

        {isDownloadRunning && (
          <p className="mx-4 mb-2 text-xs text-amber-600 dark:text-amber-400">
            {t('dependencyUpdates.waitForDownloads')}
          </p>
        )}

        <div className="flex items-center gap-2 border-t border-border/60 px-3 py-2.5">
          <Button
            size="sm"
            className="flex-1"
            onClick={() => void runUpdateAll()}
            disabled={isUpdatingAll || isDownloadRunning || count === 0}
          >
            {isUpdatingAll ? (
              <>
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                {updatingDependency
                  ? t('dependencyUpdates.updatingName', {
                      name: DEPENDENCY_NAMES[updatingDependency],
                    })
                  : t('dependencyUpdates.updating')}
              </>
            ) : (
              t('dependencyUpdates.updateAll')
            )}
          </Button>
          {onOpenDependencies && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setOpen(false);
                onOpenDependencies();
              }}
            >
              <ExternalLink className="w-4 h-4 mr-1.5" />
              {t('dependencyUpdates.details')}
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
