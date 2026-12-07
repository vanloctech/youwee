import { FolderDown } from 'lucide-react';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  HistoryItem,
  HistorySelectionBar,
  HistoryToolbar,
  SelectionCheckbox,
} from '@/components/history';
import { ThemePicker } from '@/components/settings/ThemePicker';
import { EmptyStateIllustration } from '@/components/shared/EmptyStateIllustration';
import { useHistory } from '@/contexts/HistoryContext';
import type { HistoryEntry } from '@/lib/types';
import { cn } from '@/lib/utils';

const INITIAL_VISIBLE_HISTORY_ITEMS = 10;
const HISTORY_RENDER_BATCH_SIZE = 40;

export function HistoryPage() {
  const { t } = useTranslation('pages');
  const { entries, loading, totalCount } = useHistory();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_HISTORY_ITEMS);
  const visibleEntries = useMemo(() => entries.slice(0, visibleCount), [entries, visibleCount]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  // Drop selections that are no longer listed (deleted, or hidden by a filter/search).
  useEffect(() => {
    setSelectedIds((current) => {
      if (current.size === 0) return current;
      const listed = new Set(entries.map((entry) => entry.id));
      const next = new Set([...current].filter((id) => listed.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [entries]);

  const toggleSelected = useCallback((id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  useEffect(() => {
    setVisibleCount(
      entries.length === 0 ? 0 : Math.min(INITIAL_VISIBLE_HISTORY_ITEMS, entries.length),
    );
  }, [entries]);

  useEffect(() => {
    if (visibleCount >= entries.length) return;

    const timeout = window.setTimeout(() => {
      setVisibleCount((current) => Math.min(entries.length, current + HISTORY_RENDER_BATCH_SIZE));
    }, 32);

    return () => window.clearTimeout(timeout);
  }, [entries.length, visibleCount]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex-shrink-0 flex items-center justify-between h-12 sm:h-14 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <h1 className="text-base sm:text-lg font-semibold">{t('library.title')}</h1>
          {totalCount > 0 && (
            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              {t('library.downloads', { count: totalCount })}
            </span>
          )}
        </div>
        <ThemePicker />
      </header>

      {/* Subtle divider */}
      <div className="mx-4 sm:mx-6 h-px bg-gradient-to-r from-transparent via-border/50 to-transparent" />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex-shrink-0 p-4 sm:p-6">
          <HistoryToolbar />
        </div>

        {/* Subtle divider */}
        <div className="mx-4 sm:mx-6 h-px bg-gradient-to-r from-transparent via-border/40 to-transparent" />

        {/* History list */}
        <div className="flex-1 flex flex-col overflow-hidden px-4 sm:px-6 pt-3">
          {entries.length > 0 && (
            <div className="flex-shrink-0 pb-2">
              <HistorySelectionBar
                entries={entries}
                selectionMode={selectionMode}
                selectedIds={selectedIds}
                onSelectionModeChange={setSelectionMode}
                onSelectedIdsChange={setSelectedIds}
              />
            </div>
          )}
          <div className="flex-1 min-h-0 overflow-y-auto">
            {loading && entries.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="animate-pulse text-muted-foreground">{t('library.loading')}</div>
              </div>
            ) : entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <EmptyStateIllustration className="mb-5" icon={FolderDown} />
                <h3 className="text-lg font-semibold mb-2">{t('library.emptyTitle')}</h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  {t('library.emptyDescription')}
                </p>
              </div>
            ) : (
              <div className="space-y-2 pb-4">
                {visibleEntries.map((entry) => (
                  <HistoryListRow
                    key={entry.id}
                    entry={entry}
                    selectable={selectionMode}
                    selected={selectionMode && selectedIds.has(entry.id)}
                    onToggleSelected={toggleSelected}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface HistoryListRowProps {
  entry: HistoryEntry;
  selectable: boolean;
  selected: boolean;
  onToggleSelected: (id: string) => void;
}

/**
 * Memoized so a selection click re-renders only the row it changes, not every entry. The
 * item keeps its place in the tree in both modes, so toggling selection mode does not remount it.
 */
const HistoryListRow = memo(function HistoryListRow({
  entry,
  selectable,
  selected,
  onToggleSelected,
}: HistoryListRowProps) {
  return (
    <div className="flex items-stretch gap-2">
      {selectable && (
        <button
          type="button"
          onClick={() => onToggleSelected(entry.id)}
          aria-pressed={selected}
          aria-label={entry.title}
          className={cn(
            'flex flex-shrink-0 items-center rounded-lg px-2 transition-colors hover:bg-muted/50',
            selected && 'bg-primary/10',
          )}
        >
          <SelectionCheckbox checked={selected} />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <HistoryItem entry={entry} />
      </div>
    </div>
  );
});
