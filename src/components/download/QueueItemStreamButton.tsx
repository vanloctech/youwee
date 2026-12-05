import { Link2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  ITEM_FRAGMENT_THREAD_OPTIONS,
  type ItemStreamOptions,
  isHlsManifestUrl,
  normalizeItemReferer,
} from '@/lib/item-stream-options';
import { cn } from '@/lib/utils';

interface QueueItemStreamButtonProps {
  itemId: string;
  url: string;
  referer?: string;
  concurrentFragments?: number;
  disabled?: boolean;
  onUpdate: (id: string, options: ItemStreamOptions) => void;
}

function hostOf(value: string): string {
  try {
    return new URL(value).hostname;
  } catch {
    return value;
  }
}

/** Per-item Referer and fragment threads, mainly for direct .m3u8 links. */
export function QueueItemStreamButton({
  itemId,
  url,
  referer,
  concurrentFragments,
  disabled,
  onUpdate,
}: QueueItemStreamButtonProps) {
  const { t } = useTranslation('universal');
  const [open, setOpen] = useState(false);
  const [refererDraft, setRefererDraft] = useState(referer ?? '');
  const [threadsDraft, setThreadsDraft] = useState<number | undefined>(concurrentFragments);

  const isHls = isHlsManifestUrl(url);
  const isActive = !!referer || !!concurrentFragments;
  const refererInvalid = refererDraft.trim() !== '' && !normalizeItemReferer(refererDraft);

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setRefererDraft(referer ?? '');
      setThreadsDraft(concurrentFragments);
    }
    setOpen(next);
  };

  const handleApply = () => {
    if (refererInvalid) return;
    onUpdate(itemId, { referer: refererDraft, concurrentFragments: threadsDraft });
    setOpen(false);
  };

  const handleClear = () => {
    onUpdate(itemId, {});
    setOpen(false);
  };

  const label = [
    referer ? hostOf(referer) : t('queue.stream.button'),
    concurrentFragments ? t('queue.stream.threadsShort', { count: concurrentFragments }) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          title={isHls && !referer ? t('queue.stream.hlsHint') : t('queue.stream.title')}
          className={cn(
            'inline-flex max-w-[200px] items-center gap-1 text-[11px] px-2 py-0.5 rounded-md border transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed',
            isActive
              ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20'
              : isHls
                ? 'border-dashed border-cyan-500/50 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10'
                : 'border-dashed border-muted-foreground/30 text-muted-foreground hover:border-muted-foreground/50 hover:text-foreground hover:bg-muted/50',
          )}
        >
          <Link2 className="w-3 h-3 flex-shrink-0" />
          <span className="truncate">{label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-80 p-0"
        align="start"
        side="bottom"
        sideOffset={6}
        collisionPadding={8}
      >
        <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-3">
          <Link2 className="h-4 w-4 text-primary" />
          <h4 className="text-sm font-medium">{t('queue.stream.title')}</h4>
        </div>

        <div className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label htmlFor={`referer-${itemId}`} className="text-[11px] text-muted-foreground">
              {t('queue.stream.referer')}
            </Label>
            <Input
              id={`referer-${itemId}`}
              value={refererDraft}
              onChange={(event) => setRefererDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleApply();
              }}
              placeholder="https://example.com/play/123"
              className={cn('h-8 text-xs', refererInvalid && 'border-red-500/60')}
              spellCheck={false}
              autoComplete="off"
            />
            <p
              className={cn(
                'text-[10px] leading-relaxed',
                refererInvalid ? 'text-red-500' : 'text-muted-foreground',
              )}
            >
              {refererInvalid ? t('queue.stream.refererInvalid') : t('queue.stream.refererHint')}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px] text-muted-foreground">{t('queue.stream.threads')}</Label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setThreadsDraft(undefined)}
                className={cn(
                  'h-7 rounded px-2 text-[11px] font-medium transition-colors',
                  threadsDraft === undefined
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {t('queue.stream.threadsDefault')}
              </button>
              {ITEM_FRAGMENT_THREAD_OPTIONS.map((threads) => (
                <button
                  type="button"
                  key={threads}
                  onClick={() => setThreadsDraft(threads)}
                  className={cn(
                    'h-7 min-w-7 rounded px-2 text-[11px] font-medium transition-colors',
                    threadsDraft === threads
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {threads}
                </button>
              ))}
            </div>
            <p className="text-[10px] leading-relaxed text-muted-foreground">
              {t('queue.stream.threadsHint')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleApply}
              disabled={refererInvalid}
              className="h-7 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {t('queue.stream.apply')}
            </button>
            {isActive && (
              <button
                type="button"
                onClick={handleClear}
                className="h-7 rounded-md border border-dashed border-muted-foreground/30 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
              >
                {t('queue.stream.clear')}
              </button>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
